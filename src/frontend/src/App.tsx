import { useState } from 'react';
import { CalculatorPage } from './pages/CalculatorPage';
import { ChatPage } from './pages/ChatPage';
import { Footer } from './components/Footer';

export type ChatSession = {
  userId: string;
  passcode: string;
  role: 'user' | 'admin';
};

function App() {
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);

  const handleLogin = (session: ChatSession) => {
    setChatSession(session);
  };

  const handleLogout = () => {
    setChatSession(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <main className="flex-1 flex items-center justify-center p-4">
        {chatSession ? (
          <ChatPage session={chatSession} onLogout={handleLogout} />
        ) : (
          <CalculatorPage onLogin={handleLogin} />
        )}
      </main>
      <Footer />
    </div>
  );
}

export default App;
