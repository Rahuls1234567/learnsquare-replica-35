"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { getAuthFromCookie, clearAuthCookie } from "@/lib/auth";
import { usePathname } from "next/navigation";

type AdminContextType = {
    isAdmin: boolean;
    editMode: boolean;
    setEditMode: (mode: boolean) => void;
};

const AdminContext = createContext<AdminContextType>({
    isAdmin: false,
    editMode: false,
    setEditMode: () => {},
});

export const AdminProvider = ({ children }: { children: React.ReactNode }) => {
    const pathname = usePathname();
    const [isAdmin, setIsAdmin] = useState(false);
    const [editMode, setEditMode] = useState(false);

    useEffect(() => {
        const auth = getAuthFromCookie();
        setIsAdmin(!!auth?.isAdmin);
        if (!auth) return;

        // Signed out on the server (expired, or logged in before sessions were signed).
        fetch("/api/session", { cache: "no-store" }).then((res) => {
            if (res.status !== 401) return;
            clearAuthCookie();
            setIsAdmin(false);
            setEditMode(false);
            if (window.location.pathname.startsWith("/admin")) window.location.assign("/login");
        }).catch(() => {});
    }, [pathname]);

    return (
        <AdminContext.Provider value={{ isAdmin, editMode, setEditMode }}>
            {children}
        </AdminContext.Provider>
    );
};

export const useAdmin = () => useContext(AdminContext);
