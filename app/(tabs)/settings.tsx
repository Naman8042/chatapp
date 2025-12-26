import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import * as ImagePicker from "expo-image-picker";
import { Ionicons, Feather, MaterialIcons } from "@expo/vector-icons";
import api from "../api/axiosconfig";
import WebSocketService from "../services/WebSocketService";

const USER_ID_KEY = "currentUserId";

const SettingsScreen = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Password Modal States
  const [isPassModalVisible, setPassModalVisible] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await api.post("/user/getmydetails");
      setUser(data);
    } catch (error) {
      console.error("Profile fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      const formData = new FormData();
      const fileName = uri.split("/").pop();
      const fileType = fileName?.split(".").pop();

      formData.append("file", {
        uri,
        name: fileName,
        type: `image/${fileType === 'jpg' ? 'jpeg' : fileType}`,
      } as any);

      setIsUpdating(true);
      try {
        const { data } = await api.post("/user/update-image", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setUser(data.user);
        Alert.alert("Success", "Profile photo updated!");
      } catch (err) {
        Alert.alert("Error", "Failed to upload image.");
      } finally {
        setIsUpdating(false);
      }
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword) return;
    try {
      await api.post("/user/change-password", { oldPassword, newPassword });
      Alert.alert("Success", "Password changed successfully");
      setPassModalVisible(false);
      setOldPassword("");
      setNewPassword("");
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Failed to update password");
    }
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          WebSocketService.disconnect();
          await SecureStore.deleteItemAsync(USER_ID_KEY);
          await SecureStore.deleteItemAsync("authToken");
          router.replace("/login");
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* --- Header Section --- */}
        <View className="bg-white px-6 pt-10 pb-8 items-center border-b border-slate-100">
          <TouchableOpacity onPress={handleUpdatePhoto} className="relative shadow-lg">
            <View className="w-32 h-32 rounded-full bg-emerald-100 items-center justify-center border-4 border-white overflow-hidden">
              {isUpdating ? (
                <ActivityIndicator color="#059669" />
              ) : user?.imageUrl ? (
                <Image source={{ uri: user.imageUrl }} className="w-full h-full" />
              ) : (
                <Text className="text-4xl font-bold text-emerald-700">{user?.name[0]}</Text>
              )}
            </View>
            <View className="absolute bottom-1 right-1 bg-emerald-600 p-2 rounded-full border-2 border-white">
              <Ionicons name="camera" size={18} color="white" />
            </View>
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-slate-900 mt-5">{user?.name}</Text>
          <Text className="text-slate-500 font-medium">{user?.email}</Text>
        </View>

        {/* --- Settings Options --- */}
        <View className="p-6">
          <Text className="text-slate-400 font-bold text-xs uppercase ml-2 mb-3 tracking-widest">Account</Text>
          <View className="bg-white rounded-3xl overflow-hidden border border-slate-100 mb-6">
            <SettingRow 
                icon="lock-closed-outline" 
                label="Change Password" 
                onPress={() => setPassModalVisible(true)} 
            />
            <SettingRow 
                icon="shield-checkmark-outline" 
                label="Privacy Policy" 
                isLast 
            />
          </View>

          <TouchableOpacity 
            onPress={handleLogout}
            className="flex-row items-center justify-center bg-white p-5 rounded-3xl border border-red-100 active:bg-red-50"
          >
            <Feather name="log-out" size={20} color="#EF4444" />
            <Text className="ml-3 text-red-500 font-bold text-lg">Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* --- Password Modal --- */}
      <Modal visible={isPassModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
            <View className="flex-1 justify-end bg-black/40">
                <View className="bg-white p-8 rounded-t-[40px] shadow-2xl">
                    <Text className="text-2xl font-bold text-slate-900 mb-6">Security Update</Text>
                    <TextInput 
                        secureTextEntry
                        placeholder="Current Password"
                        className="bg-slate-100 p-4 rounded-2xl mb-4 text-slate-900"
                        value={oldPassword}
                        onChangeText={setOldPassword}
                    />
                    <TextInput 
                        secureTextEntry
                        placeholder="New Password"
                        className="bg-slate-100 p-4 rounded-2xl mb-8 text-slate-900"
                        value={newPassword}
                        onChangeText={setNewPassword}
                    />
                    <View className="flex-row gap-x-4">
                        <TouchableOpacity onPress={() => setPassModalVisible(false)} className="flex-1 p-4 rounded-2xl bg-slate-100">
                            <Text className="text-center font-bold text-slate-600">Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleChangePassword} className="flex-1 p-4 rounded-2xl bg-emerald-600">
                            <Text className="text-center font-bold text-white">Save</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const SettingRow = ({ icon, label, onPress, isLast }: any) => (
  <TouchableOpacity 
    onPress={onPress}
    className={`flex-row items-center p-5 active:bg-slate-50 ${!isLast ? 'border-b border-slate-50' : ''}`}
  >
    <View className="w-10 h-10 bg-slate-50 rounded-xl items-center justify-center">
      <Ionicons name={icon} size={20} color="#64748B" />
    </View>
    <Text className="flex-1 ml-4 text-[16px] text-slate-700 font-semibold">{label}</Text>
    <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
  </TouchableOpacity>
);

export default SettingsScreen;