import React, { useState } from 'react';
import { Signal } from '../types/Signal';
import './ChatWindow.css';

interface ChatWindowProps {
  symbol: string;
  currentSignals: Signal[];
  signalHistory: Signal[];
  isConnected: boolean;
}

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  symbol,
  currentSignals,
  signalHistory,
  isConnected
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: `Hi! I'm monitoring ${symbol} for you. Ask me anything about the signals or market activity.`,
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || !isConnected) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate AI response (Phase 3 will replace with real chat service)
    setTimeout(() => {
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: generateMockResponse(userMessage.content, symbol, currentSignals),
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const suggestedQuestions = [
    `Why should I buy ${symbol}?`,
    `What's the latest ${symbol} signal?`,
    `How confident are you about ${symbol}?`,
    `What's the price target for ${symbol}?`
  ];

  return (
    <div className="chat-window">
      <div className="chat-header">
        <h3>Ask about {symbol}</h3>
        <div className="chat-status">
          {isConnected ? '🟢 Online' : '🔴 Offline'}
        </div>
      </div>

      <div className="chat-messages">
        {messages.map(message => (
          <div key={message.id} className={`message ${message.type}`}>
            <div className="message-content">
              {message.content}
            </div>
            <div className="message-time">
              {message.timestamp.toLocaleTimeString()}
            </div>
          </div>
        ))}
        
        {isTyping && (
          <div className="message assistant typing">
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="suggested-questions">
        {suggestedQuestions.map((question, index) => (
          <button
            key={index}
            className="suggested-question"
            onClick={() => setInputValue(question)}
            disabled={!isConnected}
          >
            {question}
          </button>
        ))}
      </div>

      <div className="chat-input">
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={isConnected ? `Ask about ${symbol}...` : 'Connecting...'}
          disabled={!isConnected}
          rows={2}
        />
        <button
          onClick={handleSendMessage}
          disabled={!inputValue.trim() || !isConnected}
          className="send-button"
        >
          Send
        </button>
      </div>

      <div className="chat-footer">
        <span className="phase-notice">
          💡 Phase 3 Preview - Full chat coming soon
        </span>
      </div>
    </div>
  );
};

// Mock response generator (Phase 3 will replace with real AI)
function generateMockResponse(question: string, symbol: string, signals: Signal[]): string {
  const latestSignal = signals[signals.length - 1];
  
  if (question.toLowerCase().includes('why') && question.toLowerCase().includes('buy')) {
    if (latestSignal?.recommendation === 'BUY') {
      return `Based on the latest signal, ${symbol} is a BUY with ${Math.round((latestSignal.confidence || 0.8) * 100)}% confidence. ${latestSignal.reasoning || 'Strong fundamentals and positive momentum.'}`;
    }
    return `I don't currently have a BUY signal for ${symbol}. The latest recommendation is ${latestSignal?.recommendation || 'HOLD'}.`;
  }
  
  if (question.toLowerCase().includes('latest') && question.toLowerCase().includes('signal')) {
    if (latestSignal) {
      return `The latest ${symbol} signal is ${latestSignal.recommendation} with ${Math.round((latestSignal.confidence || 0.8) * 100)}% confidence. ${latestSignal.reasoning}`;
    }
    return `No recent signals for ${symbol}. I'm monitoring for new activity.`;
  }
  
  if (question.toLowerCase().includes('confident')) {
    if (latestSignal) {
      const confidence = Math.round((latestSignal.confidence || 0.8) * 100);
      return `My confidence in the ${symbol} ${latestSignal.recommendation} signal is ${confidence}%. This is based on ${latestSignal.source || 'multiple data sources'} and current market conditions.`;
    }
    return `I need more data to assess confidence for ${symbol}. Let me monitor for new signals.`;
  }
  
  if (question.toLowerCase().includes('price target')) {
    return `Price targets will be available in Phase 3. For now, I can tell you the current ${symbol} signal is ${latestSignal?.recommendation || 'HOLD'} with ${Math.round((latestSignal?.confidence || 0.8) * 100)}% confidence.`;
  }
  
  // Default response
  return `I'm still learning about ${symbol}. In Phase 3, I'll be able to provide detailed analysis and answer complex questions. For now, I can tell you about current signals and basic market activity.`;
}