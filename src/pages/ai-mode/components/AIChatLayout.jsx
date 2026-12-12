import React, { useLayoutEffect } from "react";
import AISidebar from "./AiSidebar.jsx";
import AIHeader from "./AiHeader.jsx";
import VoiceAssistantBanner from "./VoiceAssistantBanner.jsx";
import AIMessageComposer from "./AIMessageComposer.jsx";

export default function AIChatLayout({
  sidebarOpen,
  onToggleSidebar,
  onCloseSidebar,
  userRole,
  userName,
  messageCount,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onRenameSession,
  searchQuery,
  onSearchChange,
  providerName,
  isVoiceMode,
  onToggleVoiceMode,
  isListening,
  onToggleListening,
  isSpeaking,
  onStopSpeaking,
  interimTranscript,
  voiceError,
  loading,
  inputPrompt,
  setInputPrompt,
  onSendMessage,
  children,
}) {
  useLayoutEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevHtmlOverflow = htmlEl.style.overflow;
    const prevBodyOverflow = bodyEl.style.overflow;

    window.scrollTo(0, 0);
    htmlEl.style.overflow = "hidden";
    bodyEl.style.overflow = "hidden";

    return () => {
      htmlEl.style.overflow = prevHtmlOverflow;
      bodyEl.style.overflow = prevBodyOverflow;
    };
  }, []);

  return (
    <div
      className="dashboard-app-shell fixed inset-0 flex h-[100dvh] w-full overflow-hidden bg-[#111111] text-[#FFFFFF]"
    >
      {/* Left Sidebar (Divided into Chat History & AI Copilot Hub) */}
      <AISidebar
        isOpen={sidebarOpen}
        onClose={onCloseSidebar}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={onSelectSession}
        onNewChat={onNewChat}
        onDeleteSession={onDeleteSession}
        onRenameSession={onRenameSession}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        providerName={providerName}
        onAskAiPrompt={onSendMessage}
        userRole={userRole}
        userName={userName}
        messageCount={messageCount}
      />

      {/* Main Chat Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#111111]">
        {/* Top Header */}
        <AIHeader
          onToggleSidebar={onToggleSidebar}
          isVoiceMode={isVoiceMode}
          onToggleVoiceMode={onToggleVoiceMode}
          isListening={isListening}
          isSpeaking={isSpeaking}
          providerName={providerName}
        />

        {/* Voice Assistant Status Banner */}
        <VoiceAssistantBanner
          isVoiceMode={isVoiceMode}
          isListening={isListening}
          isSpeaking={isSpeaking}
          isLoading={loading}
          interimTranscript={interimTranscript}
          voiceError={voiceError}
          onStopSpeaking={onStopSpeaking}
          onTurnOffVoice={() => onToggleVoiceMode(false)}
        />

        {/* Scrollable Center Content */}
        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          <div className="relative flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin">
            {children}
          </div>
        </div>

        {/* Fixed Bottom Message Composer */}
        <AIMessageComposer
          inputPrompt={inputPrompt}
          setInputPrompt={setInputPrompt}
          onSendMessage={onSendMessage}
          loading={loading}
          isListening={isListening}
          onToggleListening={onToggleListening}
          isVoiceMode={isVoiceMode}
          interimTranscript={interimTranscript}
          isSpeaking={isSpeaking}
          onStopSpeaking={onStopSpeaking}
          hideQuickActions={messageCount === 0}
        />
      </div>
    </div>
  );
}

