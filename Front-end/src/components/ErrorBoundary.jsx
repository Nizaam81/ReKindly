import { Component } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-screen">
          <span className="error-screen__icon"><AlertTriangle size={24} /></span>
          <h1>That page hit a snag.</h1>
          <p>Your account is safe. Refresh to try again.</p>
          <button className="button button--primary" onClick={() => window.location.reload()}>
            <RefreshCw size={17} /> Refresh page
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}
