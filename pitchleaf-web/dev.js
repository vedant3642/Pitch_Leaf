const { spawn } = require('child_process');
const os = require('os');

// Detect primary non-internal IPv4 address
function getNetworkIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    // Prefer Wi-Fi or Ethernet
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        if (!net.address.startsWith('172.') && !net.address.startsWith('169.')) {
          return net.address;
        }
      }
    }
  }
  // Fallback to any non-internal IPv4
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

const networkIp = getNetworkIp();
const port = process.env.PORT || '3000';

console.log('\n==================================================');
console.log('   PitchLeaf Web Server');
console.log(`   - Local:    http://localhost:${port}`);
console.log(`   - Network:  http://${networkIp}:${port}`);
console.log('==================================================\n');

// Spawn next dev
const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const child = spawn(cmd, ['next', 'dev', '-H', '0.0.0.0', '-p', port], {
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: true,
  env: process.env,
});

child.stdout.on('data', (data) => {
  let str = data.toString();
  // Replace misleading 0.0.0.0 in Next.js output banner with the real Network IP
  if (str.includes('http://0.0.0.0:')) {
    str = str.replace(/http:\/\/0\.0\.0\.0:(\d+)/g, `http://${networkIp}:$1`);
  }
  process.stdout.write(str);
});

child.stderr.on('data', (data) => {
  process.stderr.write(data);
});

child.on('close', (code) => {
  process.exit(code);
});

