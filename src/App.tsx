import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageCircle, Bot, Image, X } from 'lucide-react';
import { formatWebhookResponse } from './utils/responseFormatter';

// Declarar MathJax para TypeScript
declare global {
  interface Window {
    MathJax: any;
  }
}

interface Message {
  id: string;
  text?: string;
  image?: string;
  imageFile?: File;
  sender: 'user' | 'bot';
  timestamp: Date;
  status: 'sending' | 'sent' | 'error';
}

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Agregar mensaje de ejemplo al cargar
  useEffect(() => {
    // Chat vacío al inicio - solo mostrar respuestas reales del webhook
  }, []);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
    
    // Re-renderizar MathJax cuando cambien los mensajes
    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise().catch((err: any) => console.log('MathJax error:', err));
    }
  }, [messages]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const convertImageToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const sendMessage = async () => {
    if (!selectedImage || isLoading) return;

    let imageBase64;
    try {
      imageBase64 = await convertImageToBase64(selectedImage);
    } catch (error) {
      console.error('Error converting image:', error);
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      text: `[Imagen: ${selectedImage.name}]`,
      image: imageBase64,
      imageFile: selectedImage,
      sender: 'user',
      timestamp: new Date(),
      status: 'sending'
    };

    setMessages(prev => [...prev, userMessage]);
    
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsLoading(true);

    try {
      // Crear FormData para enviar archivo binario
      const formData = new FormData();
      formData.append('image', selectedImage);
      formData.append('imageBase64', imageBase64);
      formData.append('imageType', selectedImage.type);
      formData.append('imageName', selectedImage.name);
      formData.append('timestamp', new Date().toISOString());
      formData.append('user', 'chat-user');
      
      // También enviar como JSON para compatibilidad
      const jsonPayload = {
        imageBase64: imageBase64,
        timestamp: new Date().toISOString(),
        user: 'chat-user',
        imageType: selectedImage.type,
        imageName: selectedImage.name
      };

      // Enviar como FormData (archivo binario)
      const response = await fetch('https://n8n.srv880021.hstgr.cloud/webhook-test/JN38', {
        method: 'POST',
        body: formData,
      });

      // Update user message status
      setMessages(prev => prev.map(msg => 
        msg.id === userMessage.id 
          ? { ...msg, status: response.ok ? 'sent' : 'error' }
          : msg
      ));

      if (response.ok) {
        const responseText = await response.text();
        console.log('🔄 Respuesta cruda del webhook:', responseText);
        const formattedResponse = formatWebhookResponse(responseText);
        console.log('✅ Respuesta formateada:', formattedResponse);
        
        // Agregar respuesta del bot con la respuesta del webhook formateada
        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: formattedResponse || responseText || 'Sin respuesta del webhook',
          sender: 'bot',
          timestamp: new Date(),
          status: 'sent'
        };

        setTimeout(() => {
          setMessages(prev => [...prev, botMessage]);
        }, 500);
      } else {
        // Manejar respuesta de error
        let errorText;
        try {
          errorText = await response.text();
          console.log('❌ Error del webhook:', errorText);
        } catch (e) {
          errorText = `Error ${response.status}: ${response.statusText}`;
        }
        
        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: `## ❌ **ERROR DEL WEBHOOK**\n\n**Código:** ${response.status} - ${response.statusText}\n\n**Respuesta:** ${errorText || 'Sin respuesta del servidor'}\n\n**URL:** https://n8n.srv880021.hstgr.cloud/webhook-test/JN38`,
          sender: 'bot',
          timestamp: new Date(),
          status: 'sent'
        };

        setTimeout(() => {
          setMessages(prev => [...prev, botMessage]);
        }, 500);
      }
    } catch (error) {
      console.error('❌ Error de conexión:', error);
      
      // Agregar mensaje de error de conexión en el chat
      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        text: `## ❌ **ERROR DE CONEXIÓN**\n\n**Error:** ${error instanceof Error ? error.message : 'Error desconocido'}\n\n**URL:** https://n8n.srv880021.hstgr.cloud/webhook-test/JN38\n\n**Sugerencia:** Verifica que el webhook esté disponible y funcionando.`,
        sender: 'bot',
        timestamp: new Date(),
        status: 'sent'
      };
      
      setTimeout(() => {
        setMessages(prev => [...prev, errorMessage]);
      }, 500);
      
      setMessages(prev => prev.map(msg => 
        msg.id === userMessage.id 
          ? { ...msg, status: 'error' }
          : msg
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageSelectAndSend = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleImageSelect(e);
      sendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl h-[600px] bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="bg-white border-b border-gray-100 p-6 flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Chat Assistant</h1>
            <p className="text-sm text-gray-500">Envía imágenes para análisis con IA</p>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-3">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <Bot className="w-8 h-8 text-blue-500" />
              </div>
              <div>
                <h2 className="text-xl font-medium text-gray-900 mb-2">¡Hola! 👋</h2>
                <p className="text-gray-600 max-w-sm">
                  Selecciona una imagen para enviarla al webhook de n8n y ver la respuesta real formateada.
                </p>
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-3 transition-all duration-300 ease-out transform hover:scale-[1.02] ${
                  message.sender === 'user'
                    ? 'bg-blue-500 text-white rounded-br-md'
                    : 'bg-gray-50 text-gray-900 rounded-bl-md border border-gray-200'
                }`}
              >
                {message.image && (
                  <div className="mb-2">
                    <img 
                      src={message.image} 
                      alt="Imagen enviada" 
                      className="max-w-full h-auto rounded-lg shadow-sm"
                      style={{ maxHeight: '200px' }}
                    />
                  </div>
                )}
                {message.text && (
                  <div className={`text-sm leading-relaxed whitespace-pre-wrap ${
                    message.sender === 'bot' ? 'font-mono' : ''
                  }`}>
                    {message.text.split('\n').map((line, index) => {
                      // Detectar títulos principales (##)
                      if (line.startsWith('## ')) {
                        return (
                          <div key={index} className={`font-bold mt-4 mb-3 text-lg ${
                            line.includes('❌') ? 'text-red-700' : 'text-blue-700'
                          }`}>
                            {line.replace('## ', '').replace(/\*\*/g, '')}
                          </div>
                        );
                      }
                      // Detectar subtítulos (###)
                      if (line.startsWith('### ')) {
                        return (
                          <div key={index} className="font-semibold text-gray-800 mt-3 mb-2 text-base">
                            {line.replace('### ', '').replace(/\*\*/g, '')}
                          </div>
                        );
                      }
                      // Detectar separadores
                      if (line.trim() === '---') {
                        return (
                          <hr key={index} className="my-4 border-gray-300" />
                        );
                      }
                      // Detectar ecuaciones en bloque $$...$$
                      if (line.includes('$$')) {
                        return (
                          <div key={index} className="my-4 p-4 bg-blue-50 rounded-lg border border-blue-200 text-center font-mono text-base overflow-x-auto">
                            {line}
                          </div>
                        );
                      }
                      // Detectar ecuaciones inline con $...$
                      if (line.includes('$') && !line.includes('$$')) {
                        return (
                          <div key={index} className="mt-1 font-mono overflow-x-auto">
                            {line}
                          </div>
                        );
                      }
                      // Detectar tablas markdown
                      if (line.includes('|') && (line.includes('Variable') || line.includes('---'))) {
                        return (
                          <div key={index} className="my-3 overflow-x-auto">
                            <div className="font-mono text-sm bg-gray-50 p-2 rounded border">
                              {line}
                            </div>
                          </div>
                        );
                      }
                      // Detectar respuesta final con 🎯
                      if (line.includes('🎯')) {
                        return (
                          <div key={index} className="font-bold text-green-700 mt-3 p-3 bg-green-50 rounded-lg border border-green-200 overflow-x-auto">
                            {line}
                          </div>
                        );
                      }
                      // Detectar elementos de lista numerada
                      if (line.match(/^\d+\.\s/)) {
                        return (
                          <div key={index} className="ml-4 text-gray-700 mt-1">
                            {line}
                          </div>
                        );
                      }
                      // Detectar elementos de lista con viñetas
                      if (line.trim().startsWith('*') || line.trim().startsWith('-') || line.trim().startsWith('•')) {
                        return (
                          <div key={index} className="ml-4 text-gray-700 mt-1">
                            {line}
                          </div>
                        );
                      }
                      // Detectar texto con negritas
                      if (line.includes('**')) {
                        const parts = line.split('**');
                        return (
                          <div key={index} className="mt-1 overflow-x-auto">
                            {parts.map((part, partIndex) => 
                              partIndex % 2 === 1 ? 
                                <strong key={partIndex} className="font-semibold text-gray-900">{part}</strong> : 
                                <span key={partIndex}>{part}</span>
                            )}
                          </div>
                        );
                      }
                      // Línea normal
                      return line.trim() ? (
                        <div key={index} className="mt-1 overflow-x-auto">
                          {line}
                        </div>
                      ) : (
                        <div key={index} className="h-2"></div>
                      );
                    })}
                  </div>
                )}
                <div className="flex items-center justify-between mt-2 text-xs opacity-70">
                  <span>{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {message.sender === 'user' && (
                    <span className={`ml-2 ${
                      message.status === 'sending' ? 'text-blue-200' :
                      message.status === 'sent' ? 'text-blue-200' :
                      'text-red-200'
                    }`}>
                      {message.status === 'sending' ? '⏳' :
                       message.status === 'sent' ? '✓' : '✗'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-100 p-4">
          {/* Image Preview */}
          {imagePreview && (
            <div className="mb-4 relative">
              <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div className="flex items-start space-x-3">
                  <img 
                    src={imagePreview} 
                    alt="Vista previa" 
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{selectedImage?.name}</p>
                    <p className="text-xs text-gray-500">
                      {selectedImage && (selectedImage.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    onClick={removeImage}
                    className="p-1 hover:bg-gray-200 rounded-full transition-colors"
                  >
                    <X className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="flex space-x-3">
            {/* Image Selection Button */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center space-x-2"
            >
              <Image className="w-5 h-5" />
              <span>{selectedImage ? 'Cambiar' : 'Seleccionar'}</span>
            </button>

            {/* Send Button */}
            <button
              type="button"
              onClick={sendMessage}
              disabled={!selectedImage || isLoading}
              className="px-6 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center space-x-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;