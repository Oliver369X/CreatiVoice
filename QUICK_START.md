# 🚀 Inicio Rápido - CreatiVoice

## ⚡ Despliegue en 3 Pasos

### 1. Configurar Modal (si no lo has hecho)

```bash
pip install modal
modal setup
modal token new
```

### 2. Servir en Desarrollo

```bash
cd CreatiVoice
modal serve src.app
```

Esto iniciará:
- ✅ Servidor Web (frontend)
- ✅ Moshi (speech-to-speech con GPU A10G)
- ✅ LLM Service (Phi-3 con GPU A10G)

**Nota:** La primera vez tomará ~5-10 min descargando modelos. ¡Modal los cachea después!

### 3. Abrir en el Navegador

Modal te mostrará una URL como:
```
https://[tu-usuario]--quillman-web-dev.modal.run
```

¡Abre esa URL y empieza a crear! 🎨

## 🎯 Cómo Usar los 5 Modos

### 🎭 Story Mixer
1. Selecciona el modo "Story Mixer"
2. **Habla** el inicio de una historia
3. Moshi responderá con voz
4. **Escribe** detalles adicionales
5. El LLM continuará la historia en texto

### 🎵 Lyric Lab
1. Selecciona "Lyric Lab"
2. **Escribe** el tema de la canción
3. El LLM generará letras
4. **Habla** para refinar ideas
5. Moshi puede recitar las letras

### 🗣️ Debate Arena
1. Selecciona "Debate Arena"
2. **Habla** tu argumento
3. Moshi puede responder con voz
4. **Escribe** para obtener contra-argumentos del LLM
5. Practica tu retórica

### 📚 Language Fusion
1. Selecciona "Language Fusion"
2. **Habla** en el idioma que aprendes
3. Moshi responderá
4. **Escribe** frases para que el LLM las corrija
5. Aprende de las correcciones

### 💭 Idea Storm
1. Selecciona "Idea Storm"
2. **Escribe** el tema para brainstorming
3. El LLM generará múltiples ideas
4. **Habla** para explorar cada idea
5. Moshi te ayudará a desarrollarlas

## 🎤 Control de Voz

- **Círculo gris** = Micrófono apagado
- **Círculo rojo pulsante** = Micrófono activo
- El círculo crece con tu voz (indicador de volumen)
- Click para activar/desactivar

## 💾 Historial

- **Guardado automático:** Cada modo guarda su historial en localStorage
- **Limpiar:** Usa el botón "🗑️ Limpiar" para borrar el historial del modo actual
- **Privacidad:** Todo se guarda en tu navegador, no en servidores

## 🔄 Tipos de Mensajes

La interfaz muestra 3 tipos de mensajes:

| Color | Tipo | Origen |
|-------|------|--------|
| 🔵 Azul | Tu mensaje | Lo que escribes |
| 🟣 Morado | IA Voz | Respuesta de Moshi (voz→texto) |
| 🟢 Verde | IA Texto | Respuesta del LLM |

## 🚀 Despliegue en Producción

Cuando estés listo para producción:

```bash
modal deploy src.app
```

Tu app estará en:
```
https://[tu-usuario]--quillman-web.modal.run
```

## 💰 Costos

- **Desarrollo (`modal serve`):** GRATIS (créditos de Modal)
- **Producción (`modal deploy`):** 
  - ~$1.10/hora por GPU (Moshi)
  - ~$1.10/hora por GPU (LLM)
  - Solo pagas cuando alguien usa la app
  - Las GPUs se apagan después de 5 min sin uso

**Ejemplo:** Si usas la app 1 hora real al mes = ~$2.20/mes

## ⚙️ Personalización Rápida

### Cambiar Colores de un Modo

Edita `src/frontend/app.jsx`:

```javascript
story: {
  // ...
  color: 'from-purple-500 to-pink-500', // ← Cambia esto
}
```

### Cambiar el Modelo LLM

Edita `src/llm_service.py`:

```python
MODEL_NAME = "meta-llama/Llama-3.2-3B-Instruct"  # ← Cambia esto
```

### Ajustar Temperatura del LLM

Edita `src/llm_service.py`:

```python
self.sampling_params = SamplingParams(
    temperature=0.8,  # ← Más alto = más creativo, más bajo = más conservador
    # ...
)
```

## 🐛 Solución de Problemas

### "WebSocket connection failed"
- Asegúrate de que `modal serve` esté corriendo
- Revisa que tu firewall permita WebSockets

### "Warming up model..."
- Primera vez toma 5-10 min descargando modelos
- Espera a que aparezca "Connection established"

### El micrófono no funciona
- Permite permisos de micrófono en tu navegador
- Usa HTTPS (Modal lo provee automáticamente)

### Respuestas muy lentas
- Normal la primera vez (cold start)
- Después de 1-2 mensajes debería ser rápido
- Verifica tu conexión a internet

### El LLM responde en inglés
- Phi-3 es multilingüe pero prefiere inglés
- Intenta escribir prompts más claros en español
- O cambia a un modelo más hispanohablante

## 📚 Recursos

- [Documentación de Modal](https://modal.com/docs)
- [Moshi GitHub](https://github.com/kyutai-labs/moshi)
- [Phi-3 Model Card](https://huggingface.co/microsoft/Phi-3-mini-4k-instruct)
- [README completo](./CREATIVOICE_README.md)

## 🎉 ¡Listo!

Ya puedes empezar a crear contenido único combinando voz y texto. 

**Tip:** Prueba combinar todos los modos en una sesión creativa:
1. Brainstorm ideas con 💭 Idea Storm
2. Desarrolla la mejor con 🎭 Story Mixer  
3. Crea la letra con 🎵 Lyric Lab
4. Practica presentarla con 🗣️ Debate Arena

¡Diviértete! 🚀🎨
