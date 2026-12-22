import { useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { DataSourceBanner } from "./DataSourceBanner";
import { useAppDispatch } from "@/store/hooks";
import { fetchTeams } from "@/store/slices/teamsSlice";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(fetchTeams());
  }, [dispatch]);

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">
      <Sidebar />
      <main className="flex flex-1 flex-col overflow-hidden">
        <DataSourceBanner />
        {children}
      </main>
    </div>
  );
}
