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
  Image,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Feather } from "@expo/vector-icons";
import api from "@/app/api/axiosconfig";

const SignupScreen: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // --- Image Picker Logic ---
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permission Required", "We need access to your photos to set a profile picture.");
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSignup = async () => {
    if (!name || !email || !password) {
      Alert.alert("Error", "Please complete all fields");
      return;
    }

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("email", email.trim().toLowerCase());
      formData.append("password", password);

      if (image) {
        const fileName = image.split("/").pop() || "profile.jpg";
        const fileType = fileName.split(".").pop();
        
        // Correct FormData structure for React Native file uploads
        formData.append("file", {
          uri: image,
          name: fileName,
          type: `image/${fileType === 'jpg' ? 'jpeg' : fileType}`,
        } as any);
      }

      const response = await api.post("/user/signup", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", "Account created successfully!");
        router.replace("/login");
      } else {
        Alert.alert("Signup Failed", response.data.message || "Something went wrong");
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert("Error", "Could not reach the server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 px-8 pt-10 pb-10"
        >
          {/* Header */}
          <View className="items-center mb-8">
            <Text className="text-3xl font-bold text-slate-900">Create Account</Text>
            <Text className="text-slate-500 mt-2 text-center">
              Join us and start connecting with friends
            </Text>
          </View>

          {/* Profile Photo Picker */}
          <View className="items-center mb-8">
            <TouchableOpacity 
              onPress={pickImage}
              className="w-24 h-24 rounded-full bg-slate-100 justify-center items-center overflow-hidden border-2 border-emerald-500"
            >
              {image ? (
                <Image source={{ uri: image }} className="w-full h-full" />
              ) : (
                <Feather name="user" size={40} color="#94A3B8" />
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={pickImage}>
              <Text className="text-emerald-600 font-semibold mt-3">Choose A Photo</Text>
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <View className="space-y-4">
            <View>
              <Text className="text-slate-600 font-medium mb-2 ml-1">Username</Text>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-4 h-14">
                <Feather name="user" size={20} color="#64748B" />
                <TextInput
                  className="flex-1 ml-3 text-slate-800"
                  placeholder="Enter Your Username"
                  value={name}
                  onChangeText={setName}
                />
              </View>
            </View>

            <View>
              <Text className="text-slate-600 font-medium mb-2 ml-1">Email</Text>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-4 h-14">
                <Feather name="mail" size={20} color="#64748B" />
                <TextInput
                  className="flex-1 ml-3 text-slate-800"
                  placeholder="Enter Your Email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            <View>
              <Text className="text-slate-600 font-medium mb-2 ml-1">Password</Text>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-4 h-14">
                <Feather name="lock" size={20} color="#64748B" />
                <TextInput
                  className="flex-1 ml-3 text-slate-800"
                  placeholder="Enter Your Password"
                  secureTextEntry={!isPasswordVisible}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity onPress={() => setIsPasswordVisible(!isPasswordVisible)}>
                  <Feather name={isPasswordVisible ? "eye" : "eye-off"} size={20} color="#64748B" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Signup Button */}
            <TouchableOpacity
              onPress={handleSignup}
              disabled={isLoading}
              className={`h-14 rounded-2xl justify-center items-center mt-6 shadow-md ${
                isLoading ? "bg-emerald-300" : "bg-emerald-600"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white text-lg font-bold">Signup</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View className="flex-row justify-center mt-8">
            <Text className="text-slate-500">Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/login")}>
              <Text className="text-emerald-600 font-bold">Log In</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </ScrollView>
    </SafeAreaView>
  );
};

// CRITICAL FIX: Ensure the component is the default export
export default SignupScreen;