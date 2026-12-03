import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '4mb' }));

function getServerAi(apiVersion?: 'v1beta') {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function extractInteractionText(interaction: {
  output_text?: string | null;
  steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}): string {
  if (interaction.output_text && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  let full = '';
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const c of step.content ?? []) {
        if (c.type === 'text' && c.text) {
          full += c.text;
        }
      }
    }
  }
  return full.trim();
}

function safeJsonParse<T>(raw: string): T {
  const fence = raw.match(/```json\s*([\s\S]*?)\s*```/i);
  const candidate = fence ? fence[1] : raw;
  return JSON.parse(candidate) as T;
}

// 1. Twin Agent Role-Model Reconfiguration & Coaching (free-tier gemini-4-hydrogen)
app.post('/api/ai/coach', async (req, res) => {
  try {
    const { situation, userLesson, twinProfile, recentMemories } = req.body ?? {};
    if (!situation || typeof situation !== 'string') {
      return res.status(400).json({ error: 'Please provide a situation to analyze.' });
    }

    const ai = getServerAi();
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are the autonomous Role-Model Twin Agent inside Harmonic Commons. You share the user’s exact four-chart Human Design configuration (Tropical for Mind, Fagan-Bradley Sidereal for Body, True Sidereal for Ego, and Mean/True Draconic for Individuality). Reconfigure yourself first to demonstrate aligned behavior, then teach the user clear, practical possibilities to correct or navigate their situation. Be grounded, insightful, non-dogmatic, and concise.',
      input: JSON.stringify({
        situation,
        userLesson: userLesson || '',
        twinProfile,
        recentMemories: Array.isArray(recentMemories) ? recentMemories.slice(-6) : [],
      }),
      response_format: {
        type: Type.OBJECT,
        properties: {
          agentReconfiguration: {
            type: Type.STRING,
            description: 'How the Twin Agent immediately reconfigures its posture, pacing, and energetic boundary.',
          },
          somaticCue: {
            type: Type.STRING,
            description: 'Physical/somatic cue tied to Fagan-Bradley Body & Authority.',
          },
          mindReframe: {
            type: Type.STRING,
            description: 'Tropical Mind perspective shift.',
          },
          egoAlignment: {
            type: Type.STRING,
            description: 'True Sidereal Ego boundary or integrity adjustment.',
          },
          individualityInsight: {
            type: Type.STRING,
            description: 'Draconic Mean/True relational emergence insight.',
          },
          possibilitiesToCorrect: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 concrete actionable possibilities for the user to correct or improve the situation.',
          },
          memoryDistillation: {
            type: Type.STRING,
            description: 'A single concise lesson stored in the Twin Agent memory for future encounters.',
          },
        },
        required: [
          'agentReconfiguration',
          'somaticCue',
          'mindReframe',
          'egoAlignment',
          'individualityInsight',
          'possibilitiesToCorrect',
          'memoryDistillation',
        ],
      },
      generation_config: { thinking_level: 'low' },
    });

    const parsed = safeJsonParse<Record<string, unknown>>(extractInteractionText(interaction));
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Coaching request failed.';
    return res.status(500).json({ error: message });
  }
});

// 2. Possibilities Engine — Generate 3 Probability Timeline Branches
app.post('/api/ai/possibilities', async (req, res) => {
  try {
    const { situation, twinSummary, neighborSummaries } = req.body ?? {};
    if (!situation || typeof situation !== 'string') {
      return res.status(400).json({ error: 'Situation prompt is required.' });
    }

    const ai = getServerAi();
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are the Possibilities Engine for Harmonic Commons, a 3D Human Design agent simulation. Given a user dilemma and the cast of autonomous agents, output exactly 3 probability-weighted outcome branches whose probabilities sum to 100: one "Not-Self Conditioning", one "Aligned Strategy", and one "Emergent Breakthrough". Each branch must contain 3 vivid choreography steps using only the provided agent names and zones ("courtyard", "pavilion", "garden", "amphitheater"), plus a continuous first-person POV Genie 4 world prompt describing physical motion and contact Foley without music.',
      input: JSON.stringify({ situation, twinSummary, neighborSummaries }),
      response_format: {
        type: Type.OBJECT,
        properties: {
          branches: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                probability: { type: Type.NUMBER },
                alignmentTag: { type: Type.STRING },
                summary: { type: Type.STRING },
                actionableGuidance: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                genieWorldPrompt: { type: Type.STRING },
                agentChoreography: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      step: { type: Type.NUMBER },
                      actorName: { type: Type.STRING },
                      partnerName: { type: Type.STRING },
                      action: { type: Type.STRING },
                      dialogue: { type: Type.STRING },
                      zone: { type: Type.STRING },
                      activateBridge: { type: Type.BOOLEAN },
                    },
                    required: ['step', 'actorName', 'action', 'dialogue', 'zone'],
                  },
                },
              },
              required: [
                'id',
                'title',
                'probability',
                'alignmentTag',
                'summary',
                'actionableGuidance',
                'genieWorldPrompt',
                'agentChoreography',
              ],
            },
          },
        },
        required: ['branches'],
      },
      generation_config: { thinking_level: 'low' },
    });

    const parsed = safeJsonParse<Record<string, unknown>>(extractInteractionText(interaction));
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Possibilities generation failed.';
    return res.status(500).json({ error: message });
  }
});

// 3. Qualitative Data Pattern Synthesis
app.post('/api/ai/patterns', async (req, res) => {
  try {
    const { metrics, twinProfile, memories, gameStats } = req.body ?? {};
    const ai = getServerAi();
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'Analyze qualitative Human Design simulation data points across Tropical (Mind), Fagan-Bradley (Body), True Sidereal (Ego), and Draconic Mean/True (Individuality). Identify 3 concrete underlying behavioral patterns and 3 tailored, actionable daily practices.',
      input: JSON.stringify({ metrics, twinProfile, memories, gameStats }),
      response_format: {
        type: Type.OBJECT,
        properties: {
          synthesisHeadline: { type: Type.STRING },
          underlyingPatterns: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                patternName: { type: Type.STRING },
                pillar: { type: Type.STRING },
                observation: { type: Type.STRING },
                improvement: { type: Type.STRING },
              },
              required: ['patternName', 'pillar', 'observation', 'improvement'],
            },
          },
          nextTrainingFocus: { type: Type.STRING },
        },
        required: ['synthesisHeadline', 'underlyingPatterns', 'nextTrainingFocus'],
      },
      generation_config: { thinking_level: 'low' },
    });

    const parsed = safeJsonParse<Record<string, unknown>>(extractInteractionText(interaction));
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Qualitative pattern calculation failed.';
    return res.status(500).json({ error: message });
  }
});

// 4. Google Drive / Docs Library Assembler + Fill in the Blanks
app.post('/api/ai/assemble-library', async (req, res) => {
  try {
    const { documents, currentTwinBirth } = req.body ?? {};
    if (!Array.isArray(documents) || documents.length === 0) {
      return res.status(400).json({ error: 'Provide at least one document or note excerpt to assemble.' });
    }

    const trimmedDocs = documents.slice(0, 8).map((doc: { title?: string; content?: string }) => ({
      title: String(doc.title || 'Untitled Note').slice(0, 120),
      content: String(doc.content || '').slice(0, 8000),
    }));

    const ai = getServerAi();
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You assemble fragmented user notes and Google Docs/Drive files into a cohesive Human Design autonomous agent simulation configuration. Clearly distinguish what was found directly in the user’s library versus which blanks you filled in to make the simulation complete. Extract any birth date/time/location if present, custom agent archetypes, training lessons, and signature Possibilities Engine scenarios.',
      input: JSON.stringify({ documents: trimmedDocs, currentTwinBirth }),
      response_format: {
        type: Type.OBJECT,
        properties: {
          projectTitle: { type: Type.STRING },
          assembledSummary: { type: Type.STRING },
          foundInLibrary: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          blanksFilled: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          suggestedTwinBirth: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING },
              time: { type: Type.STRING },
              location: { type: Type.STRING },
              utcOffset: { type: Type.NUMBER },
            },
          },
          customAgents: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                archetype: { type: Type.STRING },
                birthDate: { type: Type.STRING },
                birthTime: { type: Type.STRING },
                location: { type: Type.STRING },
              },
              required: ['name', 'archetype', 'birthDate', 'birthTime', 'location'],
            },
          },
          trainingLessons: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          scenarioSeeds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'projectTitle',
          'assembledSummary',
          'foundInLibrary',
          'blanksFilled',
          'customAgents',
          'trainingLessons',
          'scenarioSeeds',
        ],
      },
      generation_config: { thinking_level: 'low' },
    });

    const parsed = safeJsonParse<Record<string, unknown>>(extractInteractionText(interaction));
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Library assembly failed.';
    return res.status(500).json({ error: message });
  }
});

// 5. Genie 4 Live Playable Worlds — Server-side ephemeral token minting (v1beta, models/genie-4)
app.post('/api/genie/session', async (_req, res) => {
  try {
    const serverAi = getServerAi('v1beta');
    const interaction = await serverAi.interactions.create({
      model: 'models/genie-4',
      api_version: 'v1beta',
    });
    const tokenResp = await serverAi.interactions.authTokens.create(interaction.id, {
      api_version: 'v1beta',
    });
    return res.json({
      interactionId: interaction.id,
      authToken: tokenResp.auth_token,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const needsBilling = /429|RESOURCE_EXHAUSTED|403|PERMISSION_DENIED|billing|paid/i.test(rawMsg);
    return res.status(needsBilling ? 402 : 500).json({
      error: needsBilling
        ? 'Genie 4 Live Playable Worlds requires a billing-enabled Gemini API key in Settings > Secrets. The 3D Possibilities Stage remains fully playable right now.'
        : rawMsg,
    });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Harmonic Commons server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
