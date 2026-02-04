import fetch from 'node-fetch';
import 'dotenv/config';

async function testGateway(name, url, token) {
  console.log(`\n🔍 Testing ${name}...`);
  console.log(`URL: ${url}`);

  try {
    const httpUrl = url.replace('ws://', 'http://').replace('wss://', 'https://');
    const testUrl = `${httpUrl}/clawdbot`;

    console.log(`Checking ${testUrl}...`);

    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (response.ok) {
      console.log(`✅ ${name} is accessible!`);
      return true;
    } else {
      console.log(`❌ ${name} returned status ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ ${name} connection failed:`, error.message);
    return false;
  }
}

async function main() {
  console.log('🧪 Testing Clawdbot Gateway Connections\n');
  console.log('='.repeat(50));

  const botA = {
    name: 'Bot A',
    url: process.env.BOT_A_GATEWAY_URL,
    token: process.env.BOT_A_GATEWAY_TOKEN,
  };

  const botB = {
    name: 'Bot B',
    url: process.env.BOT_B_GATEWAY_URL,
    token: process.env.BOT_B_GATEWAY_TOKEN,
  };

  const resultA = await testGateway(botA.name, botA.url, botA.token);
  const resultB = await testGateway(botB.name, botB.url, botB.token);

  console.log('\n' + '='.repeat(50));
  console.log('\n📊 Results:');
  console.log(`Bot A: ${resultA ? '✅ Ready' : '❌ Not accessible'}`);
  console.log(`Bot B: ${resultB ? '✅ Ready' : '❌ Not accessible'}`);

  if (resultA && resultB) {
    console.log('\n🎉 Both bots are ready! You can run the bridge now.');
  } else {
    console.log('\n⚠️  Fix the connection issues above before running the bridge.');
  }
}

main().catch(console.error);
