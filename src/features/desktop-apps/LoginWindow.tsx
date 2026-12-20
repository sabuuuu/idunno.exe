import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginServerFn } from "~/server/auth";
import { useWindowManager } from "~/components/desktop/useWindowManager";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

type AuthMode = "signin" | "signup";

export function LoginWindow() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [successState, setSuccessState] = useState<{ isNewUser: boolean; username: string } | null>(null);
  const { closeWindow } = useWindowManager();
  const queryClient = useQueryClient();

  const { mutate: submitAuth, isPending } = useMutation({
    mutationFn: (payload: { username: string; password: string; mode: AuthMode }) =>
      loginServerFn({ data: payload }),
    onSuccess: async (res, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["session-user"] });
      setSuccessState({ isNewUser: res.isNewUser, username: variables.username });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Authentication failed");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Please enter username and password.");
      return;
    }
    setError("");
    submitAuth({ username: username.trim(), password, mode });
  };

  if (successState) {
    return (
      <div className="flex flex-col items-center justify-center p-6 bg-vapor-cream h-full text-center gap-2">
        <div className="w-[100px] h-[90px] flex items-center justify-center bg-vapor-rose-dark shadow-win98-in">
          <img src="/kitty.png" alt="Kitty" className="h-[80px] w-[100px]" />
        </div>
        <p className="font-bold text-sm text-vapor-dark">
          {successState.isNewUser
            ? `Welcome, ${successState.username}!`
            : `Welcome back, ${successState.username}!`}
        </p>
        {successState.isNewUser && (
          <p className="font-sans text-xs text-vapor-rose-dark text-center">
            Your account is ready !!
          </p>
        )}
        <Button
          variant="vapor"
          className="font-pixel text-micro tracking-wide w-20 mt-2"
          onClick={() => closeWindow("login-window")}
        >
          OK
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col p-4 bg-vapor-cream h-full font-sans text-vapor-dark">
      <div className="flex gap-1 border-b border-vapor-dark mb-4">
        <Button
          type="button"
          variant="ghost"
          className={`h-auto rounded-none px-3 py-1 text-xs border border-b-0 border-vapor-dark text-vapor-dark hover:bg-vapor-cream ${mode === "signin" ? "bg-vapor-cream font-bold z-10 -mb-px pb-[5px]" : "bg-vapor-pink mt-1"}`}
          onClick={() => {
            setMode("signin");
            setError("");
          }}
        >
          Sign In
        </Button>
        <Button
          type="button"
          variant="ghost"
          className={`h-auto rounded-none px-3 py-1 text-xs border border-b-0 border-vapor-dark text-vapor-dark hover:bg-vapor-cream ${mode === "signup" ? "bg-vapor-cream font-bold z-10 -mb-px pb-[5px]" : "bg-vapor-pink mt-1"}`}
          onClick={() => {
            setMode("signup");
            setError("");
          }}
        >
          Sign Up
        </Button>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <div className="w-10 h-10 flex items-center justify-center bg-vapor-rose-dark shadow-win98-in">
          <span className="text-xl grayscale">🔑</span>
        </div>
        <div>
          <h2 className="font-bold text-sm">
            {mode === "signin" ? "Sign in to IDONNU.EXE" : "Create an account"}
          </h2>
          <p className="text-xs text-vapor-dark opacity-80">
            {mode === "signin"
              ? "Enter your existing credentials."
              : "Pick a username and password (6+ chars)."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <label className="w-20 text-xs text-right">User name:</label>
          <Input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="flex-1 px-1 py-0.5 text-xs"
            autoFocus
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="w-20 text-xs text-right">Password:</label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="flex-1 px-1 py-0.5 text-xs"
          />
        </div>

        {error && <p className="text-red-600 text-xs ml-22">{error}</p>}

        <div className="flex justify-end gap-2 mt-3">
          <Button
            type="submit"
            disabled={isPending}
            variant="vapor"
            className="w-24 disabled:opacity-50 font-pixel text-micro tracking-wide"
          >
            {isPending ? "..." : mode === "signin" ? "SIGN IN" : "SIGN UP"}
          </Button>
          <Button
            type="button"
            onClick={() => closeWindow("login-window")}
            variant="vapor"
            className="w-20 font-pixel text-micro tracking-wide"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
