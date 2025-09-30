"""
LLM Service - Servicio de modelo de lenguaje usando vLLM en Modal
"""

import modal
from .common import app

# Imagen con vLLM y modelo pequeño pero potente
llm_image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install(
        "vllm==0.6.3.post1",
    )
)

# Usar un modelo pequeño pero capaz como Phi-3
MODEL_NAME = "microsoft/Phi-3-mini-4k-instruct"
MODEL_REVISION = "main"

@app.cls(
    image=llm_image,
    gpu="A10G",
    scaledown_window=300,
    timeout=600,
)
@modal.concurrent(max_inputs=10)
class LLMService:
    @modal.enter()
    def load_model(self):
        from vllm import LLM, SamplingParams
        
        # Cargar el modelo con vLLM
        self.llm = LLM(
            model=MODEL_NAME,
            revision=MODEL_REVISION,
            trust_remote_code=True,
            max_model_len=2048,
            gpu_memory_utilization=0.9,
        )
        self.sampling_params = SamplingParams(
            temperature=0.8,
            top_p=0.95,
            max_tokens=512,
        )
        print(f"LLM {MODEL_NAME} loaded successfully")

    @modal.method()
    def generate(self, prompt: str, mode: str = "creative") -> str:
        """
        Genera texto basado en el prompt y modo
        
        Modos:
        - creative: Para historias, letras, ideas creativas
        - debate: Para argumentos y contra-argumentos
        - language: Para correcciones y traducciones
        - brainstorm: Para generar múltiples ideas
        """
        
        # System prompts según el modo
        system_prompts = {
            "creative": "Eres un escritor creativo que genera historias cautivadoras y letras de canciones.",
            "debate": "Eres un debatidor experto que presenta argumentos sólidos y contra-argumentos.",
            "language": "Eres un profesor de idiomas que corrige y explica con claridad.",
            "brainstorm": "Eres un facilitador creativo que genera ideas innovadoras.",
            "story": "Eres un narrador magistral. Continúa la historia de forma emocionante y descriptiva."
        }
        
        system = system_prompts.get(mode, system_prompts["creative"])
        
        # Formato para Phi-3
        full_prompt = f"<|system|>{system}<|end|><|user|>{prompt}<|end|><|assistant|>"
        
        outputs = self.llm.generate([full_prompt], self.sampling_params)
        return outputs[0].outputs[0].text.strip()

    @modal.method()
    def generate_multiple(self, prompt: str, num_outputs: int = 3) -> list[str]:
        """Genera múltiples variaciones para brainstorming"""
        sampling_params = SamplingParams(
            temperature=0.9,
            top_p=0.95,
            max_tokens=256,
            n=num_outputs,
        )
        
        system = "Eres un generador de ideas creativas. Genera ideas únicas y diferentes."
        full_prompt = f"<|system|>{system}<|end|><|user|>{prompt}<|end|><|assistant|>"
        
        outputs = self.llm.generate([full_prompt], sampling_params)
        return [output.text.strip() for output in outputs[0].outputs]
