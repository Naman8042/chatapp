// src/services/WebSocketService.js
import { WS_URL } from "../api/axiosconfig"; // Import the correct WS URL

class WebSocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map(); // Stores handlers (callbacks) for different message types
    this.isReady = false;
  }

  /**
   * Initializes the WebSocket connection.
   * It ensures only one connection is open per user ID.
   * @param {string} userId The ID of the currently logged-in user.
   */
  connect(userId) {
    // Prevent reconnecting if already open
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.isReady = true;
      return;
    }

    // Close any existing, zombie, or failed connection
    if (this.socket) {
      this.socket.close();
    }

    this.socket = new WebSocket(WS_URL);

    // --- Event Handlers ---

    this.socket.onopen = () => {
      console.log("WebSocket connected successfully.");
      this.isReady = true;
      // 1. Send setup message immediately upon connection to register the user
      this.send(JSON.stringify({ type: "setup", user: userId }));

      // Notify listeners (e.g., ChatDetailScreen) that the connection is ready
      this.listeners.get("connected")?.({ type: "connected" });
    };

    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        // console.log('WS Message received:', data.type); // Uncomment for debugging

        // 2. Dispatch the message to the specific registered listener
        const handler = this.listeners.get(data.type);
        if (handler) {
          handler(data);
        }
      } catch (e) {
        console.error("Error processing incoming WebSocket message:", e);
      }
    };

    this.socket.onerror = (e) => {
      console.error("WebSocket error:", e.message);
      this.isReady = false;
    };

    this.socket.onclose = () => {
      console.log("WebSocket disconnected.");
      this.isReady = false;
      // Notify components that the connection is closed
      this.listeners.get("close")?.({ type: "close" });
    };
  }

  /**
   * Sends a message over the WebSocket connection.
   * @param {string} message - JSON stringified message.
   */
  send(message) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(message);
    } else {
      console.warn("WebSocket not ready. Message deferred.");
    }
  }

  /**
   * Registers a callback function to listen for a specific message type.
   * NOTE: This implementation only supports ONE listener per message type.
   * @param {string} type - The message type (e.g., 'message_received', 'sidebar').
   * @param {function} callback - The function to execute.
   */
  on(type, callback) {
    this.listeners.set(type, callback);
  }

  /**
   * Removes the listener for a specific message type.
   * @param {string} type - The message type to stop listening for.
   */
  off(type) {
    this.listeners.delete(type);
  }

  /**
   * Explicitly closes the WebSocket connection.
   */
  disconnect() {
    if (this.socket) {
      console.log("Manually closing WebSocket connection.");
      this.socket.close();
      this.socket = null;
      this.isReady = false;
    }
  }
}

// Export a singleton instance
export default new WebSocketService();
