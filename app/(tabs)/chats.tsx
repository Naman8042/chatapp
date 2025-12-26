import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  FlatList,
  TextInput,
  StatusBar,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons"; 
import api from "../api/axiosconfig";
import WebSocketService from "../services/WebSocketService";

const USER_ID_KEY = "currentUserId";

// --- Types ---
type BackendUser = { _id: string; name: string; email: string; imageUrl?: string; };
type BackendChat = {
  _id: string;
  chatName: string;
  isGroupChat: boolean;
  GroupchatPhoto: string | null;
  users: BackendUser[];
  latestMessage: { content: string | null; image?: string | null; createdAt: string; sender: { name: string }; } | null;
  updatedAt: string;
};

type ChatItemType = {
  id: string;
  name: string;
  lastMessage: string;
  time: string;
  avatarInitial: string;
  unread: number;
  imageUrl: string | null;
  updatedAt: string;
};

// --- Sub-Component: Chat List Item ---
const ChatListItem: React.FC<{ chat: ChatItemType }> = ({ chat }) => (
  <Pressable
    onPress={() => router.push(`/chat/${chat.id}`)}
    android_ripple={{ color: '#f1f5f9' }}
    className="flex-row items-center bg-white px-5 py-4 border-b border-slate-50 active:bg-slate-50"
  >
    {/* Avatar Container */}
    <View className="w-14 h-14 rounded-full bg-emerald-50 justify-center items-center mr-4 border border-emerald-100 overflow-hidden">
      {chat.imageUrl ? (
        <Image source={{ uri: chat.imageUrl }} className="w-full h-full" resizeMode="cover" />
      ) : (
        <Text className="text-emerald-700 font-bold text-xl">{chat.avatarInitial}</Text>
      )}
    </View>

    {/* Content */}
    <View className="flex-1 justify-center">
      <View className="flex-row justify-between items-center mb-1">
        <Text className="text-[17px] font-bold text-slate-900" numberOfLines={1}>
          {chat.name}
        </Text>
        {/* <Text className="text-xs text-slate-400 font-medium">{chat.time}</Text> */}
      </View>
      
      <View className="flex-row justify-between items-center">
        <Text className="text-[14px] text-slate-500 flex-1 mr-2" numberOfLines={1}>
          {chat.lastMessage}
        </Text>
        {chat.unread > 0 && (
          <View className="bg-emerald-500 px-2 py-0.5 rounded-full min-w-[20px] items-center justify-center">
            <Text className="text-white text-[10px] font-bold">{chat.unread > 9 ? "9+" : chat.unread}</Text>
          </View>
        )}
      </View>
    </View>
  </Pressable>
);

const ChatsScreen: React.FC = () => {
  const [searchText, setSearchText] = useState("");
  const [chats, setChats] = useState<ChatItemType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const formatBackendChat = useCallback((chat: BackendChat, userId: string): ChatItemType => {
    const otherUser = chat.users.find((u) => u._id !== userId);
    const displayName = chat.isGroupChat ? chat.chatName : otherUser?.name || "User";
    const avatarUrl = chat.isGroupChat ? chat.GroupchatPhoto : otherUser?.imageUrl;
    
    let lastMsg = "Tap to start chatting";
    if (chat.latestMessage) {
      lastMsg = chat.latestMessage.image ? "🖼️ Photo" : (chat.latestMessage.content || "");
    }

    const date = new Date(chat.updatedAt);
    const timeDisplay = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    return {
      id: chat._id,
      name: displayName,
      lastMessage: lastMsg,
      time: timeDisplay,
      avatarInitial: displayName.charAt(0).toUpperCase(),
      unread: 0,
      imageUrl: avatarUrl || null,
      updatedAt: chat.updatedAt,
    };
  }, []);

  const fetchChats = useCallback(async (userId: string) => {
    setIsLoading(true);
    try {
      const response = await api.post("/user/fetchchats");
      const formatted = response.data.map((c: BackendChat) => formatBackendChat(c, userId));
      formatted.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      setChats(formatted);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [formatBackendChat]);

  useEffect(() => {
    SecureStore.getItemAsync(USER_ID_KEY).then(id => {
      if (!id) return router.replace("/login");
      setCurrentUserId(id);
    });
  }, []);

  useEffect(() => {
    if (currentUserId) {
      WebSocketService.connect(currentUserId);
      fetchChats(currentUserId);
      WebSocketService.on("user_list_refresh", () => fetchChats(currentUserId));
      WebSocketService.on("sidebar", () => fetchChats(currentUserId));
      return () => {
        WebSocketService.off("user_list_refresh");
        WebSocketService.off("sidebar");
      };
    }
  }, [currentUserId, fetchChats]);

  // Filters by Name OR Last Message Content
  const filteredChats = chats.filter(c =>
    c.name.toLowerCase().includes(searchText.toLowerCase()) ||
    c.lastMessage.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <StatusBar barStyle="dark-content" />

      {/* --- HEADER --- */}
      <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
        <Text className="text-3xl font-black text-slate-900 tracking-tight">Messages</Text>
        <Pressable
          onPress={() => router.push("/(tabs)/contacts")}
          className="w-10 h-10 bg-emerald-50 rounded-full items-center justify-center active:bg-emerald-100"
        >
          <Ionicons name="add" size={28} color="#059669" />
        </Pressable>
      </View>

      {/* --- SEARCH BAR --- */}
      <View className="px-5 py-3">
        <View className="flex-row items-center bg-slate-100 rounded-2xl px-4 py-2 border border-slate-100 focus:border-emerald-200">
          <Ionicons name="search-outline" size={18} color="#94a3b8" />
          <TextInput
            className="flex-1 ml-3 text-[16px] text-slate-800 h-12"
            placeholder="Search chats or messages..."
            placeholderTextColor="#94a3b8"
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText !== "" && (
            <Pressable onPress={() => setSearchText("")}>
              <Ionicons name="close-circle" size={18} color="#cbd5e1" />
            </Pressable>
          )}
        </View>
      </View>

      {/* --- CONTENT --- */}
      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#059669" />
        </View>
      ) : filteredChats.length === 0 ? (
        <View className="flex-1 justify-center items-center px-10">
          <View className="bg-slate-50 p-6 rounded-full mb-4">
             <MaterialCommunityIcons name="message-text-outline" size={40} color="#cbd5e1" />
          </View>
          <Text className="text-lg font-bold text-slate-900">No results found</Text>
          <Text className="text-slate-500 text-center mt-2 leading-5">
            We couldn't find any conversations matching your search.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredChats}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ChatListItem chat={item} />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      )}
    </SafeAreaView>
  );
};

export default ChatsScreen;