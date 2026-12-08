import { Stack, Redirect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { Yukleniyor } from '../../components/UI';

export default function AuthLayout() {
  const { user, loading, registering } = useAuth();

  if (loading) return <Yukleniyor />;

  if (user && !registering) {
    return <Redirect href="/dashboard" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }} />
  );
}
