# 🎨 CreatiVoice - Asistente Creativo Multimodal

Una aplicación innovadora que combina **voz en tiempo real (Moshi)** con **generación de texto (LLM)** para crear experiencias creativas únicas.

## 🚀 ¿Qué es CreatiVoice?

CreatiVoice es una plataforma que aprovecha la arquitectura de streaming de Moshi y agrega un LLM (Phi-3) para ofrecer **5 modos creativos** que combinan voz y texto:

### 🎭 Los 5 Modos Creativos

#### 1. **Story Mixer** 🎭
- **Qué hace:** Cuentas el inicio de una historia por voz → Moshi responde con voz → Escribes detalles → El LLM continúa la historia en texto
- **Uso:** Creación colaborativa de historias
- **Ejemplo:** 
  - 🎤 (Voz): "Había una vez un dragón azul..."
  - 🎤 (Moshi voz): "...que vivía en las montañas heladas..."
  - ✍️ (Texto): "¿Qué aventura vive el dragón?"
  - 📝 (LLM texto): "El dragón descubre un portal mágico que lo lleva a un mundo de cristal..."

#### 2. **Lyric Lab** 🎵
- **Qué hace:** Co-creación de letras de canciones
- **Uso:** Menciona el tema por voz → El LLM genera estrofas → Moshi las canta o recita
- **Ejemplo:**
  - 🎤 (Voz): "Una canción sobre el mar"
  - 📝 (LLM): "Olas que vienen y van, secretos del océano..."

#### 3. **Debate Arena** 🗣️
- **Qué hace:** Practica debates y argumentación
- **Uso:** Presentas tu argumento por voz → El LLM genera contra-argumentos en texto
- **Ejemplo:**
  - 🎤 (Voz): "La IA mejorará la educación"
  - 📝 (LLM contra-argumento): "Sin embargo, la educación requiere empatía humana que la IA no puede replicar..."

#### 4. **Language Fusion** 📚
- **Qué hace:** Aprendizaje de idiomas con corrección en tiempo real
- **Uso:** Hablas en el idioma que aprendes → Moshi responde → El LLM corrige y explica en texto
- **Ejemplo:**
  - 🎤 (Voz en inglés): "I go to the store yesterday"
  - 📝 (LLM corrección): "✅ I *went* to the store yesterday (pasado: 'went', no 'go')"

#### 5. **Idea Storm** 💭
- **Qué hace:** Brainstorming creativo multimodal
- **Uso:** Mencionas un tema → El LLM genera múltiples ideas en texto → Discutes por voz
- **Ejemplo:**
  - ✍️ (Texto): "Ideas para startup de salud mental"
  - 📝 (LLM): "1. App de meditación con IA personalizada 2. Chatbot terapéutico 24/7 3. Red social de apoyo emocional..."

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────┐
│                   Frontend                      │
│  (React + WebSocket + Opus + LocalStorage)      │
└────────────┬───────────────────────┬────────────┘
             │                       │
             ▼                       ▼
┌────────────────────┐    ┌──────────────────────┐
│   Moshi Service    │    │    LLM Service       │
│   (Speech-to-      │    │   (Phi-3 con vLLM)   │
│    Speech AI)      │    │                      │
│   - GPU: A10G      │    │   - GPU: A10G        │
│   - Voz → Voz      │    │   - Texto → Texto    │
└────────────────────┘    └──────────────────────┘
```

### Sistema de Tags (Mensajes WebSocket)

- **Tag 1** (0x01): Audio Opus de Moshi → Cliente
- **Tag 2** (0x02): Texto transcrito de Moshi → Cliente
- **Tag 3** (0x03): Cliente → Solicitud al LLM (prompt + modo)
- **Tag 4** (0x04): Respuesta del LLM → Cliente

### Componentes Clave

1. **Moshi (`src/moshi.py`)**
   - Modelo speech-to-speech de Kyutai Labs
   - Streaming bidireccional de audio
   - Transcripción en tiempo real

2. **LLM Service (`src/llm_service.py`)**
   - Modelo Phi-3 Mini (4K context)
   - vLLM para inferencia rápida
   - 5 modos especializados

3. **Frontend (`src/frontend/`)**
   - React con hooks
   - WebAudio API para audio
   - LocalStorage para persistencia

## 🚀 Instalación y Despliegue

### Requisitos
- Python 3.11+
- Cuenta de [Modal](https://modal.com)
- Modal CLI instalado

### Instalación

```bash
# Clonar el repo
cd quillman

# Instalar dependencias
pip install -r requirements.txt

# Configurar Modal
modal setup
modal token new
```

### Desarrollo Local

```bash
# Servir la aplicación (incluye Moshi + LLM)
modal serve src.app
```

Esto abrirá:
- Frontend: `https://[tu-usuario]--quillman-web-dev.modal.run`
- Moshi WebSocket: `wss://[tu-usuario]--quillman-moshi-web-dev.modal.run/ws`

### Despliegue en Producción

```bash
modal deploy src.app
```

La app estará disponible en:
- `https://[tu-usuario]--quillman-web.modal.run`

## 💾 Persistencia de Datos

La aplicación usa **LocalStorage** del navegador para:
- Guardar historial de conversaciones por modo
- No requiere backend de base de datos
- Datos privados en el cliente

Para limpiar datos:
- Botón "🗑️ Limpiar" en cada modo
- O limpiar cache del navegador

## 🎯 Casos de Uso Reales

### Para Escritores
- Usar **Story Mixer** para superar bloqueo creativo
- **Lyric Lab** para composición de canciones

### Para Estudiantes
- **Language Fusion** para practicar idiomas
- **Debate Arena** para preparar presentaciones

### Para Equipos Creativos
- **Idea Storm** para sesiones de brainstorming
- **Story Mixer** para desarrollo de contenido

### Para Desarrolladores
- Usar como plantilla para apps multimodales
- Ejemplo de integración Moshi + LLM en Modal

## 🔧 Personalización

### Cambiar el Modelo LLM

En `src/llm_service.py`:

```python
# Cambiar a otro modelo de HuggingFace
MODEL_NAME = "meta-llama/Llama-3.2-3B-Instruct"
# o
MODEL_NAME = "mistralai/Mistral-7B-Instruct-v0.3"
```

### Agregar Nuevos Modos

En `src/frontend/app.jsx`, agregar a `MODES`:

```javascript
custom: {
  id: 'custom',
  name: '🎨 Mi Modo',
  icon: '🎨',
  description: 'Descripción de tu modo',
  placeholder: 'Placeholder...',
  color: 'from-indigo-500 to-purple-500',
  llmMode: 'creative' // o crear nuevo en llm_service.py
}
```

### Agregar Prompts Personalizados

En `src/llm_service.py`, agregar a `system_prompts`:

```python
system_prompts = {
    # ... existentes ...
    "mi_modo": "Tu prompt personalizado aquí",
}
```

## 📊 Costos Estimados (Modal)

- **Moshi (A10G)**: ~$1.10/hora (solo cuando está en uso)
- **LLM (A10G)**: ~$1.10/hora (solo cuando está en uso)
- **Scaledown**: GPUs se apagan después de 5 min sin uso
- **Costo real**: Solo pagas por tiempo activo de conversación

**Ejemplo:** 1 hora de uso real = ~$2.20

## 🛠️ Tecnologías Usadas

- **Backend:**
  - [Modal](https://modal.com) - Infraestructura serverless
  - [Moshi](https://github.com/kyutai-labs/moshi) - Speech-to-speech AI
  - [vLLM](https://github.com/vllm-project/vllm) - LLM inference
  - [Phi-3](https://huggingface.co/microsoft/Phi-3-mini-4k-instruct) - Modelo de lenguaje
  - FastAPI - Web framework
  - WebSocket - Comunicación bidireccional

- **Frontend:**
  - React - UI framework
  - Tailwind CSS - Estilos
  - Web Audio API - Procesamiento de audio
  - Opus Codec - Compresión de audio
  - LocalStorage - Persistencia

## 🚧 Limitaciones Conocidas

1. **Idioma de Moshi:** Principalmente inglés/francés
2. **Latencia:** Depende de conexión a internet
3. **GPU por usuario:** Cada sesión usa 1 GPU (costoso para muchos usuarios simultáneos)
4. **Sin persistencia servidor:** Los datos solo están en el navegador

## 🔮 Futuras Mejoras

- [ ] Soporte para más idiomas en Moshi
- [ ] Integración con Whisper para mejor transcripción
- [ ] Backend de base de datos opcional
- [ ] Exportar conversaciones a PDF/Markdown
- [ ] Modo colaborativo multi-usuario
- [ ] Integración con herramientas de productividad

## 📝 Licencia

Este proyecto usa:
- Moshi: Ver [licencia de Kyutai Labs](https://github.com/kyutai-labs/moshi)
- Phi-3: [MIT License](https://huggingface.co/microsoft/Phi-3-mini-4k-instruct)

## 🤝 Contribuciones

¡Contribuciones bienvenidas! Este es un proyecto educativo para explorar:
- Aplicaciones multimodales
- Streaming bidireccional
- Integración de modelos de IA
- Arquitectura serverless

## 📞 Soporte

Para problemas o preguntas:
1. Revisa la [documentación de Modal](https://modal.com/docs)
2. Consulta el [repo de Moshi](https://github.com/kyutai-labs/moshi)
3. Abre un issue en el repo

---

**¡Disfruta creando con CreatiVoice!** 🎨🚀
