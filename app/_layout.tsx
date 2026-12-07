import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../src/store';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen
            name="menu"
            options={{
              presentation: 'transparentModal',
              animation: 'fade',
              contentStyle: { backgroundColor: 'transparent' },
            }}
          />
          <Stack.Screen name="despensa" />
          <Stack.Screen name="produto" />
          <Stack.Screen name="receitas" />
          <Stack.Screen name="receita" />
          <Stack.Screen name="receita-editar" />
          <Stack.Screen name="unidades" />
          <Stack.Screen name="unidade" />
          <Stack.Screen name="listas" />
          <Stack.Screen name="lista" />
          <Stack.Screen name="lojas" />
          <Stack.Screen name="loja" />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
