import CredentialsProvider from "next-auth/providers/credentials";
import NextAuth from "next-auth";
import connectMongoDB from "@/config/mongodb";
import {User} from "@/models/item";
import { compare } from "bcryptjs";

const handler = NextAuth({
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "text" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                await connectMongoDB();

                if (!credentials?.email || !credentials?.password) return null;

                const user = await User.findOne({ email: credentials.email }).lean() as
                    | { _id: any; email: string; username: string; password: string }
                    | null;

                if (!user) return null;

                const valid = await compare(credentials.password, user.password);
                if (!valid) return null;

                return {
                    id: user._id.toString(),
                    email: user.email,
                    name: user.username,
                };
            },
        }),
    ],

    session: { strategy: "jwt" },

    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.email = user.email;
                token.name = user.name;
            }
            return token;
        },

        async session({ session, token }) {
        session.user = {
            name: token.name,
            email: token.email
        };
        return session;
        }
    },
});

export { handler as GET, handler as POST };
