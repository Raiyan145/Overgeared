import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';
import { executeGameCommand } from './src/game/service.ts';
import { findPlayerCharacter, getCharacterBundle } from './src/game/helpers.ts';
import { BACKGROUNDS, GAME_CLASSES, PORTRAITS, RACES } from './src/game/data/classes.ts';
import { DUNGEONS, REGIONS } from './src/game/data/world.ts';
import { CRAFT_RECIPES, SHOP_CATALOG } from './src/game/data/items.ts';
import { QUESTS } from './src/game/data/quests.ts';
import { getBotRuntimeInfo, startDiscordBot } from './src/bot/index.ts';
import { SLASH_COMMANDS } from './src/bot/commands.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function bootstrap() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', bot: getBotRuntimeInfo() });
  });

  app.get('/api/mmorpg/catalog', (_req, res) => {
    res.json({
      races: RACES,
      classes: GAME_CLASSES,
      portraits: PORTRAITS,
      backgrounds: BACKGROUNDS,
      regions: REGIONS,
      dungeons: DUNGEONS,
      shop: SHOP_CATALOG,
      recipes: CRAFT_RECIPES,
      quests: QUESTS,
      slashCommands: SLASH_COMMANDS.map((c) => ({ name: c.name, description: c.description })),
      bot: getBotRuntimeInfo(),
    });
  });

  app.get('/api/mmorpg/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const char = await findPlayerCharacter({ dbUserId: req.dbUserId });
      if (!char) {
        return res.json({ character: null, bundle: null, bot: getBotRuntimeInfo() });
      }
      const bundle = await getCharacterBundle(char.id);
      res.json({ character: char, bundle, bot: getBotRuntimeInfo() });
    } catch (error) {
      console.error('Error loading player profile:', error);
      res.status(500).json({ error: 'Failed to load player character.' });
    }
  });

  app.post('/api/mmorpg/command', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { command, args } = req.body as { command?: string; args?: Record<string, unknown> };
      if (!command || typeof command !== 'string') {
        return res.status(400).json({ error: 'Command name is required.' });
      }
      const response = await executeGameCommand(
        { dbUserId: req.dbUserId },
        command,
        args && typeof args === 'object' ? args : {}
      );
      res.json(response);
    } catch (error) {
      console.error('Command execution error:', error);
      res.status(500).json({ error: 'Failed to execute MMORPG command.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Aetheria Chronicles server listening on http://0.0.0.0:${port}`);
    void startDiscordBot();
  });
}

bootstrap().catch((err) => {
  console.error('Server bootstrap failed:', err);
  process.exit(1);
});
