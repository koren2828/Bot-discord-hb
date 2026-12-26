const { Client, GatewayIntentBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

client.commands = new Map();

const commandsDirectory = path.join(__dirname, 'commands');
if (fs.existsSync(commandsDirectory)) {
  const commandFiles = fs.readdirSync(commandsDirectory).filter(file => file.endsWith('.js'));
  for (const file of commandFiles) {
    const command = require(path.join(commandsDirectory, file));
    if (command.name && typeof command.execute === 'function') {
      client.commands.set(command.name, command);
    }
  }
}

client.once('ready', () => {
  console.log(`✅ מחובר כ־${client.user.tag}`);
});

client.on('messageCreate', async message => {
  if (!message.content.startsWith('!') || message.author.bot) return;

  const args = message.content.slice(1).trim().split(/ +/);
  const commandName = args.shift();

  const command = client.commands.get(commandName);
  if (!command) return;

  try {
    await command.execute(message);
  } catch (error) {
    console.error(`שגיאה בהרצת הפקודה ${commandName}:`, error);
  }
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  const STAFF_ROLE_ID = process.env.STAFF_ROLE_ID;

  if (interaction.customId === 'handling') {
    if (!STAFF_ROLE_ID) {
      return interaction.reply({
        content: '⛔ חסר הגדרה ל־STAFF_ROLE_ID.',
        ephemeral: true
      });
    }

    if (!interaction.member?.roles.cache.has(STAFF_ROLE_ID)) {
      return interaction.reply({
        content: '⛔ רק Staff יכולים ללחוץ על הכפתור.',
        ephemeral: true
      });
    }

    await interaction.update({
      content: `🛠️ בטיפול ע״י ${interaction.user}`,
      components: []
    });
  }
});

if (!process.env.TOKEN) {
  console.error('חסר משתנה סביבה TOKEN.');
  process.exitCode = 1;
} else {
  client.login(process.env.TOKEN).catch(error => {
    console.error('התחברות הבוט נכשלה:', error);
    process.exitCode = 1;
  });
}
