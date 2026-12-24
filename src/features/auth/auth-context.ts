import { createContext, useContext } from "react";
export const AuthContext = createContext<{
	locked: boolean;
	expire: () => void;
	email: string;
	googleLinked: boolean;
	userId: string;
	signOut: (notice?: string) => Promise<void>;
} | null>(null);
export function useAuth() {
	return useContext(AuthContext);
}
