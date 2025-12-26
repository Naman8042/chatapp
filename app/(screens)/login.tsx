import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Ionicons, Feather } from "@expo/vector-icons";
import api from "../api/axiosconfig";

// --- Constants ---
const USER_ID_KEY = "currentUserId";
const AUTH_TOKEN_KEY = "authToken";

const LoginScreen: React.FC = () => {
  const [name, setname] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // --- Secure Storage Logic ---
  const saveAuthData = async (token: string, userId: string) => {
    try {
      await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
      await SecureStore.setItemAsync(USER_ID_KEY, userId); 
      console.log("Auth data securely saved.");
    } catch (error) {
      console.error("Error saving auth data:", error);
      throw error; // Re-throw to handle in the login catch block
    }
  };

  const handleLogin = async () => {
    if (!name || !password) {
      Alert.alert("Input Required", "Please enter both name and password.");
      return;
    }

    setIsLoading(true);
    try {
      console.log("hello")
      const response = await api.post("/user/login", {
        name: name,
        password: password,
      });

      console.log(response)

      // Assuming your backend returns { token, user: { _id } }
      const token = response.data.token;
      const userId = response.data.user?._id || response.data._id;

      if (token && userId) {
        // Save using your provided logic
        await saveAuthData(token, userId);
        
        // Redirect to main app
        router.replace("/(tabs)/chats");
      } else {
        Alert.alert("Login Error", "Invalid response from server.");
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || "Something went wrong";
      Alert.alert("Login Failed", msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 px-8 justify-center"
      >
        {/* Branding */}
        <View className="items-center mb-12">
          <View className="w-20 h-20 bg-emerald-600 rounded-3xl justify-center items-center shadow-lg shadow-emerald-200">
            <Ionicons name="chatbubble-ellipses" size={40} color="white" />
          </View>
          <Text className="text-3xl font-bold text-slate-900 mt-6">Welcome Back</Text>
          <Text className="text-slate-500 mt-2">Sign in to stay connected</Text>
        </View>

        {/* Inputs */}
        <View className="space-y-5">
          <View>
            <Text className="text-slate-600 font-medium mb-2 ml-1">name</Text>
            <View className="flex-row items-center bg-slate-100 rounded-2xl px-4 h-14 border border-transparent focus:border-emerald-500">
              <Feather name="mail" size={20} color="#64748B" />
              <TextInput
                className="flex-1 ml-3 text-base text-slate-900"
                placeholder="Enter your name"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                value={name}
                onChangeText={setname}
              />
            </View>
          </View>

          <View>
            <Text className="text-slate-600 font-medium mb-2 ml-1">Password</Text>
            <View className="flex-row items-center bg-slate-100 rounded-2xl px-4 h-14">
              <Feather name="lock" size={20} color="#64748B" />
              <TextInput
                className="flex-1 ml-3 text-base text-slate-900"
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!isPasswordVisible}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setIsPasswordVisible(!isPasswordVisible)}>
                <Feather name={isPasswordVisible ? "eye" : "eye-off"} size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleLogin}
            disabled={isLoading}
            className={`h-14 rounded-2xl justify-center items-center mt-4 shadow-sm ${
              isLoading ? "bg-emerald-400" : "bg-emerald-600"
            }`}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-lg font-bold">Login</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View className="flex-row justify-center mt-10">
          <Text className="text-slate-500">New here? </Text>
          <TouchableOpacity onPress={() => router.push("/Signup")}>
            <Text className="text-emerald-700 font-bold">Create Account</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default LoginScreen;