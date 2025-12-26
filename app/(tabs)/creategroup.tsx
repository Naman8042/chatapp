import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, AntDesign } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as SecureStore from "expo-secure-store";
import api from "../api/axiosconfig";
import WebSocketService from "../services/WebSocketService";

interface User {
  _id: string;
  name: string;
  imageUrl?: string;
}

const USER_ID_KEY = "currentUserId";

const CreateGroup: React.FC = () => {
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [groupImage, setGroupImage] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    SecureStore.getItemAsync(USER_ID_KEY).then((id) => setCurrentUserId(id));
  }, []);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await api.post("/user/finduser", { name: searchText });
        setAllUsers(data);
      } catch (err) {
        console.error("Error fetching users:", err);
      }
    };
    fetchUsers();
  }, [searchText]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      setGroupImage(result.assets[0].uri);
    }
  };

  const toggleUserSelection = (userId: string) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter((id) => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  // Function to reset all inputs
  const clearForm = () => {
    setGroupName("");
    setSelectedUsers([]);
    setSearchText("");
    setGroupImage(null);
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) return Alert.alert("Error", "Please enter a group name");
    if (selectedUsers.length < 2) return Alert.alert("Error", "Select at least 2 users");

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("name", groupName);
      formData.append("users", JSON.stringify(selectedUsers));
      
      if (groupImage) {
        const fileName = groupImage.split("/").pop();
        const fileType = fileName?.split(".").pop();
        formData.append("file", {
          uri: groupImage,
          name: fileName,
          type: `image/${fileType}`,
        } as any);
      }

      const response = await api.post("/user/creategroup", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const chatId = response.data._id;

      if (WebSocketService.isReady) {
        WebSocketService.send(JSON.stringify({ type: "newuser", newChatId: chatId }));
        WebSocketService.send(JSON.stringify({ type: "sidebar" }));
      }

      const path = `/chat/${chatId}`;
      
      // Clear form before navigating away
      clearForm();
      
      router.push(path as any); 

    } catch (err) {
      console.error("Create Group Error:", err);
      Alert.alert("Error", "Failed to create group");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-5 py-4 flex-row items-center border-b border-slate-100">
        <TouchableOpacity onPress={() => { clearForm(); router.back(); }} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-slate-900">New Group</Text>
      </View>

      <View className="p-5 flex-row items-center bg-slate-50">
        <TouchableOpacity 
          onPress={pickImage}
          className="w-16 h-16 rounded-full bg-emerald-100 justify-center items-center overflow-hidden border-2 border-white"
        >
          {groupImage ? (
            <Image source={{ uri: groupImage }} className="w-full h-full" />
          ) : (
            <Ionicons name="camera" size={24} color="#059669" />
          )}
        </TouchableOpacity>

        <TextInput
          className="flex-1 ml-4 text-lg text-slate-900 font-semibold border-b border-emerald-500 pb-1"
          placeholder="Group Name..."
          value={groupName}
          onChangeText={setGroupName}
          placeholderTextColor="#94A3B8"
        />
      </View>

      <View className="px-5 py-3">
        <View className="flex-row items-center bg-slate-100 rounded-2xl px-4 py-2">
          <Ionicons name="search" size={20} color="#64748B" />
          <TextInput
            className="flex-1 ml-2 h-10 text-slate-800"
            placeholder="Search users to add..."
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>
      </View>

      <FlatList
        data={allUsers}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => {
          if (item._id === currentUserId) return null;
          const isSelected = selectedUsers.includes(item._id);
          
          return (
            <TouchableOpacity
              onPress={() => toggleUserSelection(item._id)}
              className={`flex-row items-center px-5 py-3 ${isSelected ? 'bg-emerald-50' : ''}`}
            >
              <View className="w-12 h-12 rounded-full bg-emerald-100 justify-center items-center mr-4 overflow-hidden border border-slate-100">
                {item.imageUrl ? (
                  <Image source={{ uri: item.imageUrl }} className="w-full h-full" />
                ) : (
                  <Text className="text-emerald-800 font-bold">{item.name.charAt(0)}</Text>
                )}
              </View>
              <Text className="flex-1 text-base font-medium text-slate-800">
                {item.name}
              </Text>
              <View className={`w-6 h-6 rounded-full border-2 ${isSelected ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300'}`}>
                {isSelected && <Ionicons name="checkmark" size={18} color="white" />}
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<Text className="text-center text-slate-400 mt-10">No users found</Text>}
      />

      <View className="p-5 border-t border-slate-100">
        <TouchableOpacity
          onPress={handleCreateGroup}
          disabled={isLoading}
          className={`h-14 rounded-2xl flex-row justify-center items-center shadow-lg ${
            isLoading ? "bg-emerald-300" : "bg-emerald-600"
          }`}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Text className="text-white text-lg font-bold mr-2">Create Group</Text>
              {/* Changed icon name to "right" to avoid case-sensitivity issues across versions */}
              {/* <AntDesign name="right" size={20} color="white" /> */}
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default CreateGroup;