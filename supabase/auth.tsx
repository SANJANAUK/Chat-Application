import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";

type User = {
  id: string;
  email: string;
  username: string;
  full_name: string;
  phone_number?: string;
  gender: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  signIn: (emailOrUsername: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    username: string,
    phoneNumber?: string,
    gender?: string
  ) => Promise<void>;
  updateProfile: (
    fullName: string,
    username: string,
    phoneNumber?: string,
    gender?: string
  ) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("chatconnect_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem("chatconnect_user");
      }
    }
    setLoading(false);
  }, []);

  // ✅ SIGNUP WITH SUPABASE AUTH
  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    username: string,
    phoneNumber?: string,
    gender: string = "male"
  ) => {
    // Check username uniqueness
    const { data: existingUser } = await supabase
      .from("users")
      .select("username")
      .eq("username", username)
      .single();
    if (existingUser) {
      throw new Error("Username is already taken");
    }

    // Sign up in Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: password.trim(),
    });
    if (error) throw new Error(error.message);

    // Get user ID from Supabase Auth
    const authUser = data.user;
    if (!authUser) throw new Error("Failed to create account");

    // Insert profile data into users table
    const { error: insertError } = await supabase.from("users").insert({
      id: authUser.id,
      user_id: authUser.id,
      email: email.trim(),
      full_name: fullName.trim(),
      name: fullName.trim(),
      username: username.trim(),
      phone_number: phoneNumber?.trim(),
      gender,
      token_identifier: email.trim(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (insertError) throw new Error(insertError.message);
  };

  // ✅ LOGIN
  const signIn = async (emailOrUsername: string, password: string) => {
    const isEmail = emailOrUsername.includes("@");

    let authResponse;
    if (isEmail) {
      authResponse = await supabase.auth.signInWithPassword({
        email: emailOrUsername.trim(),
        password: password.trim(),
      });
    } else {
      const { data: userByUsername } = await supabase
        .from("users")
        .select("email")
        .eq("username", emailOrUsername.trim())
        .single();
      if (!userByUsername) throw new Error("Invalid username or password");

      authResponse = await supabase.auth.signInWithPassword({
        email: userByUsername.email,
        password: password.trim(),
      });
    }

    if (authResponse.error) throw new Error(authResponse.error.message);

    const { data: profile } = await supabase
      .from("users")
      .select("id, email, username, full_name, phone_number, gender")
      .eq("id", authResponse.data.user?.id)
      .single();

    if (!profile) throw new Error("Profile not found");

    setUser(profile);
    localStorage.setItem("chatconnect_user", JSON.stringify(profile));
  };

  const updateProfile = async (
    fullName: string,
    username: string,
    phoneNumber?: string,
    gender: string = "male"
  ) => {
    if (!user) throw new Error("No user logged in");

    if (username !== user.username) {
      const { data: existingUser } = await supabase
        .from("users")
        .select("username")
        .eq("username", username)
        .neq("id", user.id)
        .single();
      if (existingUser) {
        throw new Error("Username is already taken");
      }
    }

    const { error } = await supabase
      .from("users")
      .update({
        full_name: fullName.trim(),
        name: fullName.trim(),
        username: username.trim(),
        phone_number: phoneNumber?.trim(),
        gender,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (error) throw new Error(error.message);

    const updatedUser: User = {
      ...user,
      full_name: fullName.trim(),
      username: username.trim(),
      phone_number: phoneNumber?.trim(),
      gender,
    };
    setUser(updatedUser);
    localStorage.setItem("chatconnect_user", JSON.stringify(updatedUser));
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    localStorage.removeItem("chatconnect_user");
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, updateProfile, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
