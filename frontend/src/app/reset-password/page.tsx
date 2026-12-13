"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ThemeToggle from "../../components/ThemeToggle";
import { ThemeProvider } from "../../context/ThemeContext";
import { api } from "../../lib/api";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!token) {
      setErrorMsg("Liên kết đặt lại mật khẩu không hợp lệ hoặc thiếu token!");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("Mật khẩu mới phải có ít nhất 6 ký tự!");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp!");
      return;
    }

    setLoading(true);
    const res = await api.auth.resetPassword({ token, newPassword });
    setLoading(false);

    if (res.success) {
      setSuccessMsg(res.message || "Đặt lại mật khẩu thành công! Đang chuyển hướng về trang đăng nhập...");
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } else {
      setErrorMsg(res.message || "Không thể đặt lại mật khẩu. Liên kết có thể đã hết hạn!");
    }
  };

  return (
    <div className="w-full max-w-[460px] bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)] p-8 sm:p-10 transition-all duration-300">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Đặt lại mật khẩu
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Nhập mật khẩu mới cho tài khoản của bạn
        </p>
      </div>

      {!token && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-sm">
          Không tìm thấy mã xác thực (token) trong đường dẫn. Vui lòng kiểm tra lại liên kết trong email.
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 text-sm">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Mật khẩu mới
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới (ít nhất 6 ký tự)"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              disabled={loading || !!successMsg}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {showPassword ? "Ẩn" : "Hiện"}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Xác nhận mật khẩu mới
          </label>
          <input
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu mới"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            disabled={loading || !!successMsg}
          />
        </div>

        <button
          type="submit"
          disabled={loading || !token || !!successMsg}
          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold shadow-lg shadow-blue-600/25 transition-all"
        >
          {loading ? "Đang xử lý..." : "Xác nhận đổi mật khẩu"}
        </button>

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            Quay lại trang đăng nhập
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <ThemeProvider>
      <div
        className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 transition-colors duration-200 relative overflow-hidden"
        style={{
          backgroundImage: `url('/geometric-bg.svg')`,
          backgroundSize: "260px 260px",
          backgroundRepeat: "repeat",
          backgroundColor: "#0d1e44",
        }}
      >
        <div className="absolute inset-0 bg-black/10 dark:bg-black/40 pointer-events-none" />

        <div className="absolute top-4 right-4 z-20">
          <ThemeToggle className="!rounded-full shadow-lg !bg-white/90 dark:!bg-slate-800/90" />
        </div>

        <div className="relative z-10 w-full flex justify-center">
          <Suspense
            fallback={
              <div className="w-full max-w-[460px] bg-white dark:bg-slate-900 rounded-2xl p-8 text-center text-slate-600 dark:text-slate-300">
                Đang tải...
              </div>
            }
          >
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </ThemeProvider>
  );
}
