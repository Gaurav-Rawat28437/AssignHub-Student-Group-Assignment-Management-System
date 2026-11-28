
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, GraduationCap } from "lucide-react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { loginUser } from "../services/authService";
import { setUser } from "../utils/userSlice";

function Login() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [email, setEmail] = useState("admin@assignhub.com");
    const [password, setPassword] = useState("Admin@123");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        setError("");

        if (!email.trim() || !password) {
            setError("Please enter your email and password.");
            return;
        }

        try {
            setLoading(true);

            const response = await loginUser({
                email: email.trim(),
                password
            });

            dispatch(setUser(response.user));

            toast.success(response.message || "Login successful!");

            if (response.user.role === "ADMIN") {
                navigate("/admin");
            } else {
                navigate("/student");
            }
        } catch (error) {
            const message =
                error.response?.data?.message || "Unable to login. Please try again.";

            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-blue-100 px-4 py-10">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-100 p-7 sm:p-9">

                <div className="flex justify-center mb-5">
                    <div className="bg-blue-600 text-white p-4 rounded-2xl shadow-md">
                        <GraduationCap size={34} />
                    </div>
                </div>

                <h1 className="text-3xl font-bold text-center text-gray-900">
                    AssignHub
                </h1>

                <p className="text-center text-gray-500 mt-2 mb-8">
                    Welcome back! Sign in to continue.
                </p>

                <form onSubmit={handleLogin} className="space-y-5">

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Email Address
                        </label>

                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={19} />

                            <input
                                type="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setError("");
                                }}
                                placeholder="Enter your email"
                                autoComplete="email"
                                required
                                className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Password
                        </label>

                        <div className="relative">
                            <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={19} />

                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setError("");
                                }}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                                className="w-full border border-gray-200 rounded-xl pl-11 pr-12 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div role="alert" className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-3">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold shadow-md hover:bg-blue-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {loading ? "Signing in..." : "Sign In"}
                    </button>
                </form>

                <div className="mt-7 text-center text-sm text-gray-500">
                    Don't have an account?{" "}
                    <button
                        type="button"
                        onClick={() => navigate("/register")}
                        className="text-blue-600 font-semibold hover:text-blue-700 hover:underline"
                    >
                        Create an account
                    </button>
                </div>

                <p className="text-center text-xs text-gray-400 mt-7">
                    Secure access to your academic workspace
                </p>
            </div>
        </div>
    );
}

export default Login;
