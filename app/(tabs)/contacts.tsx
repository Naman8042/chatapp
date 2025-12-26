import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store"; 

// --- API & WebSocket Imports ---
import api from '../api/axiosconfig'; // 👈 Use your custom axios instance
import WebSocketService from '../services/WebSocketService';

// --- Type Definitions ---
export interface User {
  _id: string;
  name: string;
  email: string;
  imageUrl?: string | null;
}

export interface Chat {
  _id: string;
  chatName: string;
  isGroupChat: boolean;
  users: User[];
  latestMessage: any;
  groupAdmin?: User;
}

const USER_ID_KEY = "currentUserId"; 

const getUserInitial = (name: string): string => {
  return name ? name.charAt(0).toUpperCase() : "?";
};

function OnlineScreen() {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [findUsers, setFindUsers] = useState<string>("");
  const [users, setUsers] = useState<User[]>([]);

  // --- Loading States ---
  const [isIdLoading, setIsIdLoading] = useState<boolean>(true);
  const [isUsersLoading, setIsUsersLoading] = useState<boolean>(false); 

  // 1. Load User ID using SecureStore
  useEffect(() => {
    const getUserId = async () => {
      try {
        const id = await SecureStore.getItemAsync(USER_ID_KEY);
        setCurrentUserId(id);
      } catch (e) {
        console.error("Failed to load user ID securely:", e);
      } finally {
        setIsIdLoading(false);
      }
    };
    getUserId();
  }, []);

  // 2. Fetch Users (Using api instance)
  const getUsers = async () => {
    if (isIdLoading || !currentUserId) return;

    setIsUsersLoading(true);
    try {
      // ✅ Using 'api' instead of 'axios'
      const response = await api.post<User[]>("/user/getall");
      setUsers(response.data);
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  // 3. Trigger getUsers after ID is loaded
  useEffect(() => {
    if (currentUserId) {
      getUsers();
    }
  }, [currentUserId]);

  // 4. Create Chat and Navigate (Using api instance)
  const CreateChat = async (userId: string) => {
    if (!currentUserId || isIdLoading) return;

    try {
      // ✅ Using 'api' instance - Base URL and Headers are handled automatically
      const response = await api.post<Chat>("/user/accesschats", { userId });

      const otherUser = response.data.users.find(
        (user) => user._id !== currentUserId
      );

      if (otherUser) {
        const chatId = response.data._id;

        // --- WEBSOCKET EMIT ---
        if (WebSocketService.isReady) {
            WebSocketService.send(JSON.stringify({ type: "newuser", newChatId: chatId }));
        }

        // --- NAVIGATION ---
        router.push(`/chat/${chatId}` as any); 
      }
    } catch (err) {
       console.error("CreateChat Error:", err);
    }
  };

  // Filter logic
  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(findUsers.toLowerCase())
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      {isIdLoading ? (
        <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#059669" />
            <Text className="mt-2 text-gray-500">Loading profile...</Text>
        </View>
      ) : (
        <View className="flex-1 w-full p-4">
          <View className="pb-4">
            <Text className="text-2xl font-bold text-gray-800">Add Users</Text>
            <View className="flex-row items-center px-4 py-2 mt-4 rounded-3xl bg-gray-100">
              <Ionicons name="search" size={20} color="#6B7280" />
              <TextInput
                placeholder="Search any user"
                className="flex-1 ml-2 text-base text-gray-700"
                value={findUsers}
                onChangeText={setFindUsers}
              />
            </View>
          </View>

          {isUsersLoading ? (
            <View className="flex-1 justify-center items-center">
              <ActivityIndicator size="large" color="#059669" />
            </View>
          ) : (
            <ScrollView className="flex-1">
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <TouchableOpacity
                    key={user._id}
                    className="flex-row items-center gap-3 bg-white border border-gray-100 rounded-2xl p-4 mb-3 shadow-sm active:bg-gray-50"
                    onPress={() => CreateChat(user._id)}
                  >
                    <View className="w-12 h-12 rounded-full overflow-hidden justify-center items-center bg-emerald-100">
                      {user.imageUrl ? (
                        <Image source={{ uri: user.imageUrl }} className="w-full h-full" />
                      ) : (
                        <Text className="text-emerald-800 font-bold text-lg">{getUserInitial(user.name)}</Text>
                      )}
                    </View>
                    <Text className="flex-1 text-lg font-medium text-gray-800" numberOfLines={1}>{user.name}</Text>
                    <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                  </TouchableOpacity>
                ))
              ) : (
                <View className="items-center mt-20">
                  <Text className="text-gray-400">No users found</Text>
                </View>
              )}
            </ScrollView>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

export default OnlineScreen;