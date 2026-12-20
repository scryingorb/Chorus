import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";
import "./additional.css";

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("Chorus page error", error);
  }

  render() {
    if (this.state.failed) {
      return <main className="app-error"><h1>Chorus hit a snag</h1><p>The page could not be displayed, but your account and posts are safe.</p><button onClick={() => window.location.assign("/messages")}>Return to messages</button><button className="secondary" onClick={() => window.location.reload()}>Reload Chorus</button></main>;
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>,
);

