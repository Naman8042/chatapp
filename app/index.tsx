// app/index.tsx
import { Redirect } from 'expo-router';

export default function Index() {
  // Redirect to your login screen on startup
  return <Redirect href="/(screens)/login" />;
}