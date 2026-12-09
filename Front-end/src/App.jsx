import { Toaster } from "react-hot-toast";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import AppRouter from "./app/AppRouter.jsx";


import "./App.css";

export default function App() {
  return (
    <>
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: "14px",
            background: "#153e49",
            color: "#fff",
            fontSize: "14px",
          },
        }}
      />
    </>
  );
}