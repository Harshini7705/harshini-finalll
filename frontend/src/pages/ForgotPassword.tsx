import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, Mail, ArrowLeft, Lock, KeyRound } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api";

export default function ForgotPassword() {
    const [step, setStep] = useState<"email" | "otp">("email");
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        const formData = new FormData(e.target as HTMLFormElement);
        const emailValue = (formData.get("email") as string)?.trim() || "";
        if (!emailValue) {
            setIsLoading(false);
            return;
        }
        try {
            await authApi.forgotPassword(emailValue);
            setEmail(emailValue);
            setStep("otp");
            toast({
                title: "OTP sent",
                description: "Check your email for the 6-digit OTP. It’s valid for 10 minutes.",
            });
        } catch (error: any) {
            toast({
                title: "Error",
                description: error?.message || "Failed to send OTP. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        const formData = new FormData(e.target as HTMLFormElement);
        const otp = (formData.get("otp") as string)?.trim() || "";
        const newPassword = formData.get("newPassword") as string;
        const confirmPassword = formData.get("confirmPassword") as string;
        if (!otp || !newPassword || !confirmPassword) {
            toast({
                title: "Missing fields",
                description: "Please enter OTP and both password fields.",
                variant: "destructive",
            });
            setIsLoading(false);
            return;
        }
        if (newPassword.length < 6) {
            toast({
                title: "Invalid password",
                description: "Password must be at least 6 characters.",
                variant: "destructive",
            });
            setIsLoading(false);
            return;
        }
        if (newPassword !== confirmPassword) {
            toast({
                title: "Passwords don't match",
                description: "New password and confirm password must match.",
                variant: "destructive",
            });
            setIsLoading(false);
            return;
        }
        try {
            await authApi.resetPassword(email, otp, newPassword);
            toast({
                title: "Password reset",
                description: "You can now sign in with your new password.",
            });
            window.location.href = "/login";
        } catch (error: any) {
            toast({
                title: "Error",
                description: error?.message || "Invalid OTP or failed to reset. Try again or request a new OTP.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background">
            <Header />

            <main className="container mx-auto px-4 py-12">
                <div className="max-w-md mx-auto">
                    <div className="text-center mb-8">
                        <div className="flex items-center justify-center gap-2.5 mb-4">
                            <div className="flex items-center justify-center w-12 h-12 bg-primary rounded-xl">
                                <MapPin className="w-6 h-6 text-primary-foreground" />
                            </div>
                        </div>
                        <h1 className="text-2xl font-bold text-foreground">Reset Password</h1>
                        <p className="text-muted-foreground mt-2">
                            {step === "email"
                                ? "Enter your email to receive an OTP"
                                : "Enter the OTP from your email and set a new password"}
                        </p>
                    </div>

                    <div className="bg-card rounded-xl border border-border p-6">
                        {step === "email" ? (
                            <>
                                <form onSubmit={handleSendOtp} className="space-y-4">
                                    <div>
                                        <Label htmlFor="email">Email address</Label>
                                        <div className="relative mt-2">
                                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                            <Input
                                                id="email"
                                                name="email"
                                                type="email"
                                                placeholder="your@email.com"
                                                className="pl-10 bg-white text-slate-900 placeholder:text-slate-400"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <Button type="submit" className="w-full" disabled={isLoading}>
                                        {isLoading ? "Sending OTP..." : "Send OTP"}
                                    </Button>
                                </form>
                                <div className="mt-6 text-center">
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center text-sm text-primary hover:underline"
                                    >
                                        <ArrowLeft className="w-4 h-4 mr-1" />
                                        Back to Login
                                    </Link>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4 p-3 bg-muted/50 rounded-lg">
                                    <Mail className="w-4 h-4 shrink-0" />
                                    <span>{email}</span>
                                </div>
                                <form onSubmit={handleResetPassword} className="space-y-4">
                                    <div>
                                        <Label htmlFor="otp">OTP (6 digits)</Label>
                                        <div className="relative mt-2">
                                            <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                            <Input
                                                id="otp"
                                                name="otp"
                                                type="text"
                                                inputMode="numeric"
                                                placeholder="000000"
                                                className="pl-10 font-mono tracking-widest bg-white text-slate-900 placeholder:text-slate-400"
                                                maxLength={6}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Label htmlFor="newPassword">New password</Label>
                                        <div className="relative mt-2">
                                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                            <Input
                                                id="newPassword"
                                                name="newPassword"
                                                type="password"
                                                placeholder="••••••••"
                                                className="pl-10 bg-white text-slate-900 placeholder:text-slate-400"
                                                minLength={6}
                                                required
                                            />
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-1">At least 6 characters</p>
                                    </div>
                                    <div>
                                        <Label htmlFor="confirmPassword">Confirm new password</Label>
                                        <div className="relative mt-2">
                                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                            <Input
                                                id="confirmPassword"
                                                name="confirmPassword"
                                                type="password"
                                                placeholder="••••••••"
                                                className="pl-10 bg-white text-slate-900 placeholder:text-slate-400"
                                                minLength={6}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <Button type="submit" className="w-full" disabled={isLoading}>
                                        {isLoading ? "Resetting..." : "Reset Password"}
                                    </Button>
                                </form>
                                <div className="mt-6 space-y-2 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setStep("email")}
                                        className="text-sm text-primary hover:underline"
                                    >
                                        Use a different email or resend OTP
                                    </button>
                                    <div>
                                        <Link
                                            to="/login"
                                            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
                                        >
                                            <ArrowLeft className="w-4 h-4 mr-1" />
                                            Back to Login
                                        </Link>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
