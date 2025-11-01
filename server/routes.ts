import type { Express } from "express";
import { createServer, type Server } from "http";
import { Server as SocketIOServer } from "socket.io";
import { storage } from "./storage";
import { 
  analyzeEmotion, 
  delegateToAssistants, 
  getAssistantResponse, 
  managerMergeResponses,
  extractMemoryFacts,
  type AssistantType 
} from "./openai";
import { z } from "zod";
import { insertConversationSchema, insertMessageSchema, insertMemorySchema, insertProjectSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  // User routes
  app.post("/api/users", async (req, res) => {
    try {
      const { id, email, displayName } = req.body;
      
      let user = await storage.getUserByEmail(email);
      if (!user) {
        user = await storage.createUser({ id, email, displayName, managerName: null });
      }
      
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/users/:userId", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/users/:userId/manager-name", async (req, res) => {
    try {
      const { managerName } = req.body;
      await storage.updateUserManagerName(req.params.userId, managerName);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Conversation routes
  app.get("/api/conversations/:userId", async (req, res) => {
    try {
      const conversations = await storage.getConversationsByUserId(req.params.userId);
      res.json(conversations);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/conversations", async (req, res) => {
    try {
      const data = insertConversationSchema.parse(req.body);
      const conversation = await storage.createConversation(data);
      res.json(conversation);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/conversations/:conversationId/messages", async (req, res) => {
    try {
      const messages = await storage.getMessagesByConversationId(req.params.conversationId);
      res.json(messages);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Memory routes
  app.get("/api/memories/:userId", async (req, res) => {
    try {
      const memories = await storage.getMemoriesByUserId(req.params.userId);
      res.json(memories);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Project routes
  app.get("/api/projects/:userId", async (req, res) => {
    try {
      const projects = await storage.getProjectsByUserId(req.params.userId);
      res.json(projects);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/projects", async (req, res) => {
    try {
      const data = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(data);
      res.json(project);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/projects/:projectId", async (req, res) => {
    try {
      await storage.updateProject(req.params.projectId, req.body);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Socket.io for real-time AI chat
  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("chat-message", async (data) => {
      const { userId, conversationId, userMessage, managerName } = data;

      try {
        // Get user memories for context
        const memories = await storage.getMemoriesByUserId(userId);
        const memoryContext = memories.map(m => m.fact).join(". ");

        // Step 1: Analyze emotion
        const emotion = await analyzeEmotion(userMessage);
        socket.emit("emotion-detected", { emotion });

        // Step 2: Determine which assistants to use
        const assistantTypes = await delegateToAssistants(userMessage);
        socket.emit("assistants-activated", { assistants: assistantTypes });

        // Step 3: Get responses from each assistant with progress updates
        const assistantResponses = [];
        for (let i = 0; i < assistantTypes.length; i++) {
          const assistant = assistantTypes[i];
          socket.emit("assistant-progress", {
            assistant,
            status: "working",
            progress: 0,
          });

          const response = await getAssistantResponse(assistant, userMessage, memoryContext);
          assistantResponses.push({ assistant, content: response });

          socket.emit("assistant-progress", {
            assistant,
            status: "done",
            progress: 100,
          });
        }

        // Step 4: Manager merges responses
        const finalResponse = await managerMergeResponses(
          userMessage,
          assistantResponses,
          managerName || "Nexar"
        );

        // Save user message
        await storage.createMessage({
          conversationId,
          role: "user",
          content: userMessage,
          emotion: null,
          assistants: null,
        });

        // Save manager response
        await storage.createMessage({
          conversationId,
          role: "manager",
          content: finalResponse,
          emotion,
          assistants: assistantTypes,
        });

        // Extract and save memory facts
        const facts = await extractMemoryFacts(userMessage, finalResponse);
        for (const fact of facts) {
          await storage.createMemory({
            userId,
            fact,
          });
        }

        socket.emit("manager-response", {
          content: finalResponse,
          emotion,
          assistants: assistantTypes,
        });
      } catch (error: any) {
        console.error("Chat error:", error);
        socket.emit("error", { message: error.message });
      }
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  return httpServer;
}
