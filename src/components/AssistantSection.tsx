import { ExternalLink, MapPin, MessageSquare, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AssistantMessage, VenueWithItems } from '../types/music';
import { buildGoogleMapsSearchUrl } from '../utils/format';

interface AssistantSectionProps {
  venues: VenueWithItems[];
  onSelectVenueOnMap: (venueId: string) => void;
}

const SUGGESTED_PROMPTS = [
  '¿Qué tiendas registradas venden guitarras?',
  '¿Qué instrumento es recomendable para comenzar a estudiar música?',
  '¿Qué escuelas del catálogo ofrecen clases de piano?',
  '¿Dónde puedo grabar o alquilar sala de ensayo en Asunción?',
];

export function AssistantSection({ venues, onSelectVenueOnMap }: AssistantSectionProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        'Hola. Estoy conectado al catálogo real de Sonora Asunción. Puedes preguntarme sobre tiendas de guitarras, escuelas con clases de piano, precios en Guaraníes o qué instrumento elegir para comenzar a estudiar música.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMessage: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setSending(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages
            .filter((m) => m.id !== 'welcome-msg')
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'No se pudo obtener respuesta del asistente.');
      }

      const assistantMessage: AssistantMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        timestamp: new Date().toISOString(),
        referencedVenueIds: Array.isArray(data.referencedVenueIds)
          ? data.referencedVenueIds
          : [],
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error de comunicación con el asistente.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <section id="asistente" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Columna de contexto y consultas de prueba */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-medium text-teal-700 mb-2">
                Asistente inteligente con Gemini API
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Consulta en tiempo real sobre tiendas, clases y precios
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Cada respuesta se genera consultando directamente los registros actuales de locales, instrumentos, clases y servicios guardados en el sistema.
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold text-slate-700">
                Consultas de prueba sugeridas
              </p>
              <div className="flex flex-col gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendQuestion(prompt)}
                    className="text-left px-4 py-3 text-sm text-slate-800 bg-teal-50/60 border border-teal-900/10 rounded-lg hover:bg-teal-100/60 hover:border-teal-600/30 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chat interactivo */}
          <div className="lg:col-span-7 bg-white border border-teal-900/15 rounded-xl overflow-hidden flex flex-col h-[540px]">
            <div className="px-5 py-3.5 bg-teal-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span className="text-sm font-semibold">
                  Asistente Sonora Asunción
                </span>
              </div>
              <span className="text-xs text-teal-50 tabular-nums">
                {venues.length} locales indexados
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-teal-50/20">
              {messages.map((msg) => {
                const referencedVenues = (msg.referencedVenueIds ?? [])
                  .map((id) => venues.find((v) => v.id === id))
                  .filter((v): v is VenueWithItems => Boolean(v));

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] px-4 py-3 rounded-xl text-sm leading-relaxed whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'bg-teal-600 text-white'
                          : 'bg-white border border-teal-900/10 text-slate-800'
                      }`}
                    >
                      {msg.content}
                    </div>

                    {referencedVenues.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 max-w-[88%]">
                        {referencedVenues.map((venue) => (
                          <div
                            key={venue.id}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-teal-900/15 rounded-lg text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectVenueOnMap(venue.id)}
                              className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline cursor-pointer"
                            >
                              <MapPin className="w-3 h-3" aria-hidden="true" />
                              <span>{venue.name}</span>
                            </button>
                            <span className="text-slate-300" aria-hidden="true">|</span>
                            <a
                              href={buildGoogleMapsSearchUrl(venue.latitude, venue.longitude)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-teal-700"
                            >
                              <span>Google Maps</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-start">
                  <div className="px-4 py-3 rounded-xl bg-white border border-teal-900/10 text-sm text-slate-500">
                    Consultando el catálogo registrado...
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                  {errorMsg}
                </div>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3.5 bg-white border-t border-teal-900/10 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Escribe tu pregunta sobre instrumentos, escuelas o precios..."
                className="flex-1 px-3.5 py-2.5 text-sm bg-teal-50/40 border border-teal-900/15 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Enviar</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
