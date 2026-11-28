import React, { useEffect, useMemo, useReducer, useRef } from 'react';
import api from '../../services/api';
import { Send, Bot, User, Zap, Lightbulb, AlertCircle } from 'lucide-react';

// --- New reducer-based implementation ---
const createMessage = (role, content) => ({ id: crypto.randomUUID(), role, content, ts: Date.now() });

const initialState = {
  messages: [
    createMessage('assistant', "Hello! I'm your Home Energy Advisor. I can analyze your energy usage, explain your bill, and suggest savings. What would you like to know?")
  ],
  input: '',
  isTyping: false,
  suggestions: [],
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'input:set':
      return { ...state, input: action.value };
    case 'msg:add':
      return { ...state, messages: [...state.messages, action.message] };
    case 'typing:set':
      return { ...state, isTyping: action.value };
    case 'suggestions:set':
      return { ...state, suggestions: action.value || [] };
    case 'error:set':
      return { ...state, error: action.error };
    case 'error:clear':
      return { ...state, error: null };
    default:
      return state;
  }
}

const QuickChip = ({ children, onClick, variant = 'neutral' }) => (
  <button
    onClick={onClick}
    className={
      variant === 'accent'
        ? 'text-xs bg-primary-50/70 dark:bg-neutral-900 hover:bg-primary-100 dark:hover:bg-neutral-800 text-primary-700 dark:text-neutral-200 px-3 py-1 rounded-full transition-colors border border-primary-100 dark:border-neutral-800'
        : 'text-xs bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-3 py-1 rounded-full transition-colors'
    }
  >
    {children}
  </button>
);

const MessageBubble = ({ message }) => {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-xs lg:max-w-md ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${isUser ? 'bg-primary-100 ml-3' : 'bg-neutral-100 dark:bg-neutral-900 mr-3'}`}>
          {isUser ? (
            <User className="w-4 h-4 text-primary-600" />
          ) : (
            <Bot className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
          )}
        </div>
        <div className={`${isUser ? 'bg-primary-600 text-white' : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100'} px-4 py-2 rounded-xl`}>
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          <p className={`text-xs mt-1 ${isUser ? 'text-primary-200' : 'text-neutral-500 dark:text-neutral-400'}`}>
            {new Date(message.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    </div>
  );
};

const AIChat = () => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { messages, input, isTyping, suggestions, error } = state;

  const messagesEndRef = useRef(null);
  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => { scrollToBottom(); }, [messages, isTyping]);

  const abortRef = useRef(null);
  useEffect(() => () => { if (abortRef.current) abortRef.current.abort(); }, []);

  const quickQuestions = useMemo(() => [
    'Why is my bill high this week?',
    'When should I run my appliances?',
    'How can I save on energy costs?',
  ], []);

  async function callChatAPI(query, userId = '1') {
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    try {
      const { data } = await api.post('/api/chat', { user_id: userId, query }, { signal: controller.signal });
      return data;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isTyping) return;

    dispatch({ type: 'error:clear' });
    dispatch({ type: 'msg:add', message: createMessage('user', trimmed) });
    dispatch({ type: 'input:set', value: '' });
    dispatch({ type: 'typing:set', value: true });

    try {
      const data = await callChatAPI(trimmed);
      if (data.error) {
        dispatch({ type: 'error:set', error: data.error });
        dispatch({ type: 'msg:add', message: createMessage('assistant', `Error: ${data.error}`) });
      } else {
        dispatch({ type: 'msg:add', message: createMessage('assistant', data.response || 'No response.') });
        dispatch({ type: 'suggestions:set', value: Array.isArray(data.suggestions) ? data.suggestions : [] });
      }
    } catch (e) {
      const message = e.name === 'AbortError' ? 'Request timed out. Try again.' : `Error connecting to AI: ${e.message}`;
      dispatch({ type: 'error:set', error: message });
      dispatch({ type: 'msg:add', message: createMessage('assistant', message) });
    } finally {
      dispatch({ type: 'typing:set', value: false });
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50" style={{ fontFamily: 'Playfair Display, serif' }}>AI Energy Advisor</h1>
        <p className="text-neutral-600 dark:text-neutral-300">Get personalized energy insights and recommendations</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Chat Interface */}
        <div className="card lg:col-span-3">
          <div className="h-96 overflow-y-auto mb-4 space-y-4" aria-live="polite" aria-busy={isTyping}>
            {messages.map((m) => (
              <div key={m.id} className="w-full">
                <MessageBubble message={m} />
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="flex max-w-xs lg:max-w-md">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-900 mr-3 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
                  </div>
                  <div className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-900">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Questions */}
          <div className="mb-4">
            <p className="text-sm text-neutral-600 dark:text-neutral-300 mb-2">Quick questions:</p>
            <div className="flex flex-wrap gap-2">
              {['Why is my bill high this week?','When should I run my appliances?','How can I save on energy costs?'].map((q) => (
                <button key={q} onClick={() => dispatch({ type: 'input:set', value: q })} className="text-xs bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-3 py-1 rounded-full transition-colors">{q}</button>
              ))}
            </div>
          </div>

          {/* Suggestions from AI */}
          {suggestions.length > 0 && (
            <div className="mb-4">
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mb-2">Suggestions:</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s, i) => (
                  <button key={i} onClick={() => dispatch({ type: 'input:set', value: s })} className="text-xs bg-primary-50/70 dark:bg-neutral-900 hover:bg-primary-100 dark:hover:bg-neutral-800 text-primary-700 dark:text-neutral-200 px-3 py-1 rounded-full transition-colors border border-primary-100 dark:border-neutral-800">{s}</button>
                ))}
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-accent-200/60 bg-accent-50 px-3 py-2 text-accent-700">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* Input Area */}
          <div className="flex space-x-2">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => dispatch({ type: 'input:set', value: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="Ask about your energy usage..."
              className="flex-1 input-field resize-none"
              aria-label="Ask about your energy usage"
            />
            <button onClick={handleSend} disabled={!input.trim() || isTyping} className="btn-primary disabled:bg-gray-300 disabled:cursor-not-allowed">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="card">
  <h3 className="font-semibold text-neutral-900 dark:text-neutral-50 mb-4">Quick Stats</h3>
  <div className="space-y-4">
    <div className="flex items-center">
      <Zap className="w-5 h-5 text-yellow-500 mr-2" />
      <div>
        <p className="text-sm font-medium">Current Usage</p>
        <p className="text-lg font-bold">14.2 kWh/day</p>
      </div>
    </div>
    <div className="flex items-center">
      <Lightbulb className="w-5 h-5 text-green-500 mr-2" />
      <div>
        <p className="text-sm font-medium">Savings Potential</p>
        <p className="text-lg font-bold">₹350/mo</p>
      </div>
    </div>
    <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800">
      <p className="text-sm text-neutral-600 dark:text-neutral-300">💡 Pro Tip:</p>
      <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1">
        Running your washing machine and dishwasher during off-peak hours could save up to ₹50 this month.
      </p>
    </div>
  </div>
</div>
      </div>
    </div>
  );
};

export default AIChat;