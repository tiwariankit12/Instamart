import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGetMyChatsQuery, useGetChatHistoryQuery, useSendMessageMutation } from '../../features/chat/chatApiSlice.js';
import { useSocket } from '../../components/SocketContext.jsx';
import { MessageSquare, Send, User } from 'lucide-react';

const VendorChatPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const socket = useSocket();

  const activeUserId = searchParams.get('userId');

  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef(null);

  // API hooks
  const { data: threadsData, refetch: refetchThreads } = useGetMyChatsQuery();
  const { data: historyData, refetch: refetchHistory } = useGetChatHistoryQuery(activeUserId, {
    skip: !activeUserId,
  });

  const [sendMsg] = useSendMessageMutation();

  const threads = threadsData?.chats || [];
  const messages = historyData?.messages || [];

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Socket listener for incoming chats
  useEffect(() => {
    if (socket) {
      socket.on('new_chat_message', () => {
        refetchHistory();
        refetchThreads();
      });

      return () => {
        socket.off('new_chat_message');
      };
    }
  }, [socket, refetchHistory, refetchThreads]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !activeUserId) return;

    try {
      await sendMsg({ receiverId: activeUserId, text: messageText.trim() }).unwrap();
      setMessageText('');
      refetchHistory();
      refetchThreads();
      
      // Stream message via Socket.io
      if (socket) {
        socket.emit('send_chat_message', {
          receiverId: activeUserId,
          message: { text: messageText.trim(), senderId: JSON.parse(localStorage.getItem('user')).id },
        });
      }
    } catch (err) {}
  };

  return (
    <div className="h-[calc(100vh-12rem)] flex bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden text-xs">
      {/* Threads Sidebar */}
      <aside className="w-1/3 border-r border-zinc-800 bg-zinc-950 flex flex-col">
        <div className="p-4 border-b border-zinc-800 font-bold uppercase tracking-wider text-zinc-300">
          Conversations
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-900">
          {threads.length === 0 ? (
            <p className="p-4 text-zinc-500 italic">No chat threads.</p>
          ) : (
            threads.map((thread) => {
              const partner = thread.participants.find(p => p._id !== (localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).id : ''));
              if (!partner) return null;
              const isActive = partner._id === activeUserId;
              
              return (
                <button
                  key={thread._id}
                  onClick={() => setSearchParams({ userId: partner._id })}
                  className={`w-full p-4 text-left hover:bg-zinc-900/50 flex items-center gap-3 transition-colors ${
                    isActive ? 'bg-zinc-900' : ''
                  }`}
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-400 shrink-0">
                    {partner.profilePhoto ? <img src={partner.profilePhoto} alt="pic" className="w-full h-full object-cover" /> : 'P'}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-zinc-200 block truncate">{partner.name}</span>
                    <span className="text-[10px] text-zinc-500 block truncate mt-0.5">{partner.role}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Message Box */}
      <section className="flex-1 flex flex-col justify-between bg-zinc-900/40">
        {activeUserId ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-zinc-800 font-bold text-zinc-300 flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
              <span>Active Dialogue</span>
            </div>

            {/* History logs */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-zinc-950/10">
              {messages.map((msg, index) => {
                const isMe = msg.senderId === (localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).id : '');
                return (
                  <div key={index} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-3 rounded-2xl max-w-xs leading-relaxed ${
                      isMe
                        ? 'bg-emerald-500 text-white rounded-tr-none'
                        : 'bg-zinc-800 text-zinc-200 rounded-tl-none border border-zinc-700/50'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Footer Form input */}
            <form onSubmit={handleSend} className="p-4 border-t border-zinc-800 flex gap-3 shrink-0">
              <input
                type="text"
                placeholder="Type your support message..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="flex-grow bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-xl shadow-lg shadow-emerald-500/10 transition-colors shrink-0"
              >
                <Send className="w-4.5 h-4.5" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-zinc-500">
            <MessageSquare className="w-10 h-10 text-zinc-700" />
            <p>Select a discussion thread from the list to start messaging.</p>
          </div>
        )}
      </section>
    </div>
  );
};

export default VendorChatPage;
