import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Alert,
  StatusBar,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import * as ImagePicker from "expo-image-picker";
import { AntDesign, Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import EmojiPicker, { type EmojiType } from 'rn-emoji-keyboard';

import api from "../../api/axiosconfig";
import WebSocketService from "../../services/WebSocketService";

const USER_ID_KEY = "currentUserId";
const DefaultAvatar = { uri: "https://via.placeholder.com/150/047857/FFFFFF?text=G" };

type MessageType = {
  _id: string;
  sender: string | { _id: string; name: string };
  content: string;
  image?: string;
  chat: string;
  createdAt: string;
};

type UserType = {
  _id: string;
  name: string;
  imageUrl?: string;
  email: string;
};

// --- Navbar Component ---
const ChatAreaNavbar: React.FC<any> = ({ name, imageUrl, isConnected, isGroup, onInfoPress }) => (
  <View className="flex-row items-center p-4 bg-white border-b border-slate-200">
    <Pressable onPress={() => router.back()} className="p-2 mr-3 active:opacity-70">
      <Ionicons name="arrow-back" size={24} color="#047857" />
    </Pressable>
    <Image source={imageUrl ? { uri: imageUrl } : DefaultAvatar} className="w-10 h-10 rounded-full mr-3 border border-emerald-300" />
    <View className="flex-1">
      <Text className="text-xl font-bold text-slate-900" numberOfLines={1}>{name}</Text>
      <Text className={`text-xs ${isConnected ? "text-green-500" : "text-red-500"}`}>
        {isConnected ? "Connected" : "Connecting..."}
      </Text>
    </View>
    {isGroup && (
      <Pressable onPress={onInfoPress} className="p-2 ml-2 active:opacity-70">
        <Ionicons name="settings-outline" size={24} color="#64748B" />
      </Pressable>
    )}
  </View>
);

// --- Message Item Component ---
const RenderMessage: React.FC<{ message: MessageType; senderId: string; onDelete: (id: string) => void }> = ({
  message,
  senderId,
  onDelete,
}) => {
  const [showTranslateIcon, setShowTranslateIcon] = useState(false);
  const [displayedContent, setDisplayedContent] = useState(message.content);
  const [isTranslated, setIsTranslated] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  const senderIdInMessage = typeof message.sender === "string" ? message.sender : message.sender._id;
  const isSender = senderIdInMessage === senderId;
  const time = new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const onClickTranslate = async () => {
    if (isSender || isTranslating || !message.content.trim()) return;
    if (isTranslated) { setDisplayedContent(message.content); setIsTranslated(false); return; }
    setIsTranslating(true);
    try {
      const { data } = await api.post(`/translate`, { sentence: message.content, fromLanguage: "en", toLanguage: "hi" });
      setDisplayedContent(data.translatedData?.translation || message.content);
      setIsTranslated(true);
    } catch (error) { Alert.alert("Translation Failed"); } finally { setIsTranslating(false); }
  };

  return (
    <Pressable
      onPress={() => !isSender && message.content.trim() && setShowTranslateIcon(!showTranslateIcon)}
      onLongPress={() => isSender && Alert.alert("Delete", "Delete message?", [{ text: "Cancel" }, { text: "Delete", onPress: () => onDelete(message._id) }])}
      className={`my-1 max-w-[85%] ${isSender ? "self-end me-4" : "self-start ms-4"}`}
    >
      <View className={`rounded-xl px-4 py-2 ${isSender ? "bg-green-600 rounded-br-none" : "bg-white rounded-tl-none border border-slate-200"}`}>
        {message.image && <Image source={{ uri: message.image }} className="h-32 w-48 rounded-md mb-2" />}
        <Text className={`text-base ${isSender ? "text-white" : "text-slate-900"}`}>{displayedContent}</Text>
        <Text className={`text-[10px] text-right mt-1 ${isSender ? "text-green-200" : "text-slate-400"}`}>{time}</Text>
        {!isSender && showTranslateIcon && (
          <Pressable onPress={onClickTranslate} className="absolute -top-2 -right-2 bg-white p-1 rounded-full border border-slate-200">
             <MaterialCommunityIcons name={isTranslated ? "format-text-rotation-none" : "translate"} size={16} color="#9333ea" />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
};

// --- Main Chat Screen ---
const ChatDetailScreen: React.FC = () => {
  const { id: chatId } = useLocalSearchParams();
  const [name, setName] = useState("Loading...");
  const [image, setImage] = useState("");
  const [senderId, setSenderId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGroup, setIsGroup] = useState(false);
  const [isConnected, setIsConnected] = useState(WebSocketService.isReady);
  
  // UI States
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [disappear, setDisappear] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);

  // Group Management States
  const [newGroupName, setNewGroupName] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserType[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    const loadData = async () => {
      const storedId = await SecureStore.getItemAsync(USER_ID_KEY);
      if (!storedId) { router.replace("/login"); return; }
      setSenderId(storedId);
      setLoading(true);
      await fetchMessages();
      await checkChatType();
      setLoading(false);
    };
    loadData();
  }, [chatId]);

  // WebSocket Logic
  useEffect(() => {
    if (!senderId || !chatId) return;
    WebSocketService.connect(senderId);
    const handleConnected = () => {
      setIsConnected(true);
      WebSocketService.send(JSON.stringify({ type: "join_chat", room: chatId }));
    };
    WebSocketService.on("connected", handleConnected);
    WebSocketService.on("message_received", (data: any) => {
      if (data.message.chat === chatId) setMessages(prev => [...prev, data.message]);
    });
    return () => { WebSocketService.off("connected"); WebSocketService.off("message_received"); };
  }, [chatId, senderId]);

  const checkChatType = async () => {
    try {
      const { data: status } = await api.post("/user/isgroupchat", { chatId });
      setIsGroup(status);
      const { data } = await api.post(status ? "/user/getgroupdetails" : "/user/getuser", { chatId });
      setName(status ? data.chatName : data.name);
      setImage(status ? data.GroupchatPhoto : data.imageUrl);
    } catch (err) { setName("Chat"); }
  };

  const fetchMessages = async () => {
    try {
      const { data } = await api.post("/user/allmessage", { chat: chatId });
      setMessages(data);
    } catch (err) { console.error(err); }
  };

  // --- Group Functions ---
  const searchUsers = async (query: string) => {
    setUserSearchQuery(query);
    if (query.length < 2) { setSearchResults([]); return; }
    setIsSearching(true);
    try {
       const { data } = await api.post("/user/finduser", { name: query });
      setSearchResults(data);
    } catch (err) { console.error(err); } finally { setIsSearching(false); }
  };

  const addUserToGroup = async (userId: string) => {
    try {
      await api.post("/user/add-to-group", { chatId, userId });
      Alert.alert("Success", "User added to group");
      setUserSearchQuery("");
      setSearchResults([]);
    } catch (err) { Alert.alert("Error", "Could not add user"); }
  };

  const updateGroupName = async () => {
    if (!newGroupName.trim()) return;
    try {
      await api.post("/user/rename-group", { chatId, chatName: newGroupName });
      setName(newGroupName);
      setNewGroupName("");
      Alert.alert("Success", "Group renamed");
    } catch (err) { Alert.alert("Error", "Failed to rename"); }
  };

  // --- Message Functions ---
  const sendMessage = async () => {
    if (!message.trim() && !imagePreview) return;
    const formData = new FormData();
    formData.append("sender", senderId!);
    formData.append("chatId", chatId as string);
    formData.append("content", message.trim());
    if (disappear) formData.append("expiresIn", "10");
    if (imagePreview) {
      const fileName = imagePreview.split("/").pop();
      formData.append("file", { uri: imagePreview, name: fileName, type: "image/jpeg" } as any);
    }
    try {
      const { data } = await api.post("/user/sendmessage", formData, { headers: { "Content-Type": "multipart/form-data" } });
      WebSocketService.send(JSON.stringify({ type: "new_message", newMessageStatus: data, roomId: chatId }));
      setMessages(prev => [...prev, data]);
      setMessage("");
      setImagePreview(null);
      setIsDrawerOpen(false);
    } catch (error) { Alert.alert("Error", "Failed to send"); }
  };

  const deleteMessage = async (messageId: string) => {
    try {
      await api.post("/user/deletemessage", { messageId });
      setMessages(prev => prev.filter(m => m._id !== messageId));
    } catch (err) { Alert.alert("Error", "Could not delete"); }
  };

  const handleEmojiSelect = (emojiObject: EmojiType) => {
    setMessage(prev => prev + emojiObject.emoji);
  };

  if (loading || !senderId) return <ActivityIndicator size="large" style={{ flex: 1 }} />;

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ChatAreaNavbar name={name} imageUrl={image} isConnected={isConnected} isGroup={isGroup} onInfoPress={() => setShowGroupModal(true)} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <RenderMessage message={item} senderId={senderId} onDelete={deleteMessage} />}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {imagePreview && (
          <View className="p-2 bg-white border-t border-slate-100 flex-row items-center">
            <Image source={{ uri: imagePreview }} className="w-12 h-12 rounded" />
            <Pressable onPress={() => setImagePreview(null)} className="ml-2"><AntDesign name="closecircle" size={20} color="red" /></Pressable>
          </View>
        )}

        {isDrawerOpen && (
          <View className="absolute bottom-16 left-3 right-3 p-4 bg-white rounded-xl shadow-lg flex-row justify-around z-50">
            <Pressable onPress={() => { setIsEmojiPickerOpen(true); setIsDrawerOpen(false); }} className="items-center"><Ionicons name="happy-outline" size={30} color="#64748B" /><Text className="text-xs">Emoji</Text></Pressable>
            <Pressable onPress={async () => { 
                let res = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
                if (!res.canceled) setImagePreview(res.assets[0].uri);
                setIsDrawerOpen(false);
            }} className="items-center"><Ionicons name="image-outline" size={30} color="#64748B" /><Text className="text-xs">Image</Text></Pressable>
            <Pressable onPress={() => setDisappear(!disappear)} className="items-center"><MaterialCommunityIcons name={disappear ? "timer" : "timer-off"} size={30} color={disappear ? "red" : "gray"} /><Text className="text-xs">Timer</Text></Pressable>
          </View>
        )}

        <View className="flex-row items-center p-3 bg-white border-t border-slate-200">
          <Pressable onPress={() => setIsDrawerOpen(!isDrawerOpen)} className="p-2 bg-slate-100 rounded-full">
            <AntDesign name={isDrawerOpen ? "close" : "plus"} size={24} color="gray" />
          </Pressable>
          <TextInput className="flex-1 mx-2 rounded-full bg-slate-100 px-4 py-2" placeholder="Message..." value={message} onChangeText={setMessage} onFocus={() => setIsDrawerOpen(false)} />
          <Pressable onPress={sendMessage} className="bg-green-600 p-2 rounded-full"><Ionicons name="send" size={20} color="white" /></Pressable>
        </View>
      </KeyboardAvoidingView>

      <EmojiPicker onEmojiSelected={handleEmojiSelect} open={isEmojiPickerOpen} onClose={() => setIsEmojiPickerOpen(false)} />

      {/* Group Settings Modal */}
      <Modal visible={showGroupModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text className="text-lg font-bold mb-4 text-center">Group Settings</Text>
            
            <TextInput className="border border-slate-200 p-2 rounded mb-2" placeholder="Rename Group" value={newGroupName} onChangeText={setNewGroupName} />
            <Pressable onPress={updateGroupName} className="bg-emerald-600 p-2 rounded mb-6"><Text className="text-white text-center">Update Name</Text></Pressable>

            <Text className="font-bold mb-2">Add Member</Text>
            <TextInput className="border border-slate-200 p-2 rounded mb-2" placeholder="Search by name or email..." value={userSearchQuery} onChangeText={searchUsers} />
            
            <View className="max-h-40">
                {isSearching ? <ActivityIndicator /> : (
                    <FlatList 
                        data={searchResults}
                        keyExtractor={(item) => item._id}
                        renderItem={({ item }) => (
                            <Pressable onPress={() => addUserToGroup(item._id)} className="flex-row items-center p-2 border-b border-slate-100">
                                <Image source={item.imageUrl ? { uri: item.imageUrl } : DefaultAvatar} className="w-8 h-8 rounded-full mr-2" />
                                <View><Text className="font-medium">{item.name}</Text><Text className="text-xs text-slate-400">{item.email}</Text></View>
                                <Ionicons name="add-circle-outline" size={24} color="#047857" style={{marginLeft: 'auto'}} />
                            </Pressable>
                        )}
                    />
                )}
            </View>

            <Pressable onPress={() => setShowGroupModal(false)} className="mt-4"><Text className="text-center text-red-500">Close</Text></Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: "white", borderRadius: 20, padding: 20 },
});

export default ChatDetailScreen;