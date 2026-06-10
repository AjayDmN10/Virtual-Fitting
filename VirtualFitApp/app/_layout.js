import { Stack } from "expo-router";
import { useEffect } from "react";
import { initDB } from "../src/db/database";

export default function Layout() {
  useEffect(() => {
    initDB();
  }, []);

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
