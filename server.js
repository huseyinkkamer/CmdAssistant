const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// OpenAI API key (opsiyonel - yoksa local AI kullanılır)
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || null;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// CMD komutlarını yükle
let commands = [];
try {
  const data = fs.readFileSync('./commands.json', 'utf8');
  commands = JSON.parse(data);
} catch (error) {
  console.error('Commands file could not be loaded:', error);
}

// Ana sayfa
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Tüm komutları getir
app.get('/api/commands', (req, res) => {
  res.json(commands);
});

// Komut ara
app.get('/api/search', (req, res) => {
  const query = req.query.q ? req.query.q.toLowerCase() : '';
  const lang = req.query.lang || 'tr';
  
  if (!query) {
    return res.json(commands);
  }
  
  try {
    const results = commands.filter(cmd => {
      const command = cmd.command.toLowerCase();
      const description = cmd.description[lang].toLowerCase();
      const category = cmd.category[lang].toLowerCase();
      
      // Keywords could be array or string, handle both
      let keywords = [];
      if (cmd.keywords && cmd.keywords[lang]) {
        keywords = Array.isArray(cmd.keywords[lang]) 
          ? cmd.keywords[lang].map(k => k.toLowerCase())
          : cmd.keywords[lang].toLowerCase().split(',').map(k => k.trim());
      }
      
      return command.includes(query) ||
             description.includes(query) ||
             category.includes(query) ||
             keywords.some(k => k.includes(query));
    });
    
    res.json(results);
  } catch (error) {
    console.error('[Search] Error:', error);
    res.status(500).json({ error: 'Search failed', message: error.message });
  }
});

// Gelişmiş AI Intent Pattern Matching
const intentPatterns = {
  tr: {
    list_files: ['dosya.*listele', 'klasör.*içeriği', 'ne.*var', 'göster.*dosya', 'listele'],
    create_folder: ['klasör.*oluştur', 'dizin.*yarat', 'yeni.*klasör', 'mkdir'],
    delete_file: ['dosya.*sil', 'kaldır', 'temizle.*dosya'],
    copy_file: ['dosya.*kopyala', 'kopyalama', 'yedekle'],
    network_info: ['ip.*adres', 'ağ.*bilgi', 'network.*info', 'internet.*ayar'],
    test_connection: ['bağlantı.*test', 'ping.*at', 'internet.*test', 'erişim.*kontrol'],
    system_info: ['sistem.*bilgi', 'donanım.*bilgi', 'pc.*özellik', 'bilgisayar.*bilgi'],
    running_processes: ['çalışan.*program', 'işlem.*liste', 'process.*list', 'task.*list'],
    kill_process: ['program.*kapat', 'işlem.*sonlandır', 'kill', 'zorla.*kapat'],
    disk_check: ['disk.*kontrol', 'hata.*tara', 'disk.*onar'],
    shutdown: ['bilgisayar.*kapat', 'pc.*kapat', 'shutdown', 'kapat'],
    restart: ['yeniden.*başlat', 'restart', 'reboot'],
    clear_screen: ['ekran.*temizle', 'konsol.*temizle', 'clear'],
    change_directory: ['dizin.*değiştir', 'klasör.*aç', 'cd', 'git'],
    show_time: ['saat', 'zaman', 'güncel.*saat'],
    show_date: ['tarih', 'güncel.*tarih', 'bugün']
  },
  en: {
    list_files: ['list.*file', 'show.*file', 'directory.*content', 'what.*in', 'dir'],
    create_folder: ['create.*folder', 'make.*directory', 'new.*folder', 'mkdir'],
    delete_file: ['delete.*file', 'remove.*file', 'erase'],
    copy_file: ['copy.*file', 'duplicate', 'backup.*file'],
    network_info: ['ip.*address', 'network.*info', 'show.*network', 'ipconfig'],
    test_connection: ['test.*connection', 'ping', 'check.*internet', 'test.*network'],
    system_info: ['system.*info', 'hardware.*info', 'pc.*spec', 'computer.*info'],
    running_processes: ['running.*program', 'process.*list', 'task.*list', 'show.*process'],
    kill_process: ['kill.*process', 'close.*program', 'terminate', 'end.*task'],
    disk_check: ['check.*disk', 'scan.*error', 'repair.*disk', 'chkdsk'],
    shutdown: ['shut.*down', 'power.*off', 'turn.*off'],
    restart: ['restart', 'reboot'],
    clear_screen: ['clear.*screen', 'clean.*console', 'cls'],
    change_directory: ['change.*directory', 'open.*folder', 'navigate', 'cd'],
    show_time: ['time', 'current.*time', 'show.*time'],
    show_date: ['date', 'current.*date', 'show.*date']
  }
};

const intentToCommand = {
  list_files: 'dir',
  create_folder: 'mkdir',
  delete_file: 'del',
  copy_file: 'copy',
  network_info: 'ipconfig',
  test_connection: 'ping',
  system_info: 'systeminfo',
  running_processes: 'tasklist',
  kill_process: 'taskkill',
  disk_check: 'chkdsk',
  shutdown: 'shutdown',
  restart: 'shutdown',
  clear_screen: 'cls',
  change_directory: 'cd',
  show_time: 'time',
  show_date: 'date'
};

function detectIntent(query, lang) {
  const patterns = intentPatterns[lang];
  const scores = {};
  
  for (const [intent, patternList] of Object.entries(patterns)) {
    let score = 0;
    for (const pattern of patternList) {
      const regex = new RegExp(pattern, 'i');
      if (regex.test(query)) {
        score += 10;
      }
    }
    if (score > 0) {
      scores[intent] = score;
    }
  }
  
  return scores;
}

function getSmartSuggestions(query, lang, commands) {
  const intentScores = detectIntent(query, lang);
  const suggestions = [];
  const queryLower = query.toLowerCase();
  
  // Command name direct lookup - "erase ne işe yarar", "what does ping do", "dir nedir"
  const commandQuestionPatterns = {
    tr: ['ne işe yarar', 'nedir', 'ne yapar', 'nasıl kullanılır', 'kullanımı', 'açıkla'],
    en: ['what does', 'what is', 'how to use', 'explain', 'usage', 'how do i']
  };
  
  const isQuestion = commandQuestionPatterns[lang].some(pattern => queryLower.includes(pattern));
  
  if (isQuestion) {
    // Extract command name from query
    const words = queryLower.split(/\s+/);
    for (const word of words) {
      const cmd = commands.find(c => c.command.toLowerCase() === word);
      if (cmd && !suggestions.find(s => s.id === cmd.id)) {
        suggestions.push({ ...cmd, score: 100, reason: 'exact' });
        break;
      }
    }
  }
  
  // Direct command name match in query
  commands.forEach(cmd => {
    const cmdName = cmd.command.toLowerCase();
    if (queryLower.includes(cmdName) && queryLower !== cmdName) {
      const existing = suggestions.find(s => s.id === cmd.id);
      if (!existing) {
        suggestions.push({ ...cmd, score: 90, reason: 'exact' });
      }
    }
  });
  
  // Intent-based suggestions
  for (const [intent, score] of Object.entries(intentScores)) {
    const cmdName = intentToCommand[intent];
    const cmd = commands.find(c => c.command === cmdName);
    if (cmd) {
      const existing = suggestions.find(s => s.id === cmd.id);
      if (!existing) {
        suggestions.push({ ...cmd, score: score + 50, reason: 'intent' });
      }
    }
  }
  
  // Keyword-based suggestions
  const keywordMatches = commands.filter(cmd => {
    const keywords = cmd.keywords[lang].map(k => k.toLowerCase());
    const description = cmd.description[lang].toLowerCase();
    
    return keywords.some(k => queryLower.includes(k)) || 
           keywords.some(k => k.includes(queryLower)) ||
           description.includes(queryLower);
  });
  
  keywordMatches.forEach(cmd => {
    const existing = suggestions.find(s => s.id === cmd.id);
    if (!existing) {
      let score = 0;
      const keywords = cmd.keywords[lang].map(k => k.toLowerCase());
      
      keywords.forEach(keyword => {
        if (queryLower.includes(keyword)) score += 5;
        if (keyword.includes(queryLower)) score += 3;
      });
      
      suggestions.push({ ...cmd, score: score + 20, reason: 'keyword' });
    }
  });
  
  // Command name exact match
  const exactMatch = commands.find(cmd => 
    queryLower === cmd.command.toLowerCase()
  );
  if (exactMatch && !suggestions.find(s => s.id === exactMatch.id)) {
    suggestions.push({ ...exactMatch, score: 100, reason: 'exact' });
  }
  
  // Sort by score
  suggestions.sort((a, b) => b.score - a.score);
  
  return suggestions.slice(0, 5);
}

// OpenAI API ile komut hakkında detaylı bilgi getir
async function getCommandDetailsFromAI(command, lang) {
  if (!OPENAI_API_KEY) {
    return null;
  }
  
  try {
    const prompt = lang === 'tr' 
      ? `Windows CMD komut satırı komutu "${command.command}" hakkında detaylı bilgi ver. Şunları içer:
1. Ne işe yaradığı (kısa açıklama)
2. Sözdizimi ve parametreleri
3. 3 pratik kullanım örneği
4. İpuçları ve uyarılar

Yanıtını markdown formatında, başlıklar kullanarak ver.`
      : `Provide detailed information about the Windows CMD command "${command.command}". Include:
1. What it does (brief explanation)
2. Syntax and parameters
3. 3 practical usage examples
4. Tips and warnings

Format your response in markdown with headings.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a Windows CMD expert. Provide clear, accurate, and helpful information about CMD commands.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 800
      })
    });
    
    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      return null;
    }
    
    return data.choices[0].message.content.trim();
  } catch (error) {
    return null;
  }
}

// OpenAI API ile suggestion (opsiyonel)
async function getOpenAISuggestion(query, lang, commands) {
  if (!OPENAI_API_KEY) {
    return null;
  }
  
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are a Windows CMD command assistant. Given a user query, suggest the most appropriate CMD command. Available commands: ${commands.map(c => c.command).join(', ')}. Respond with only the command name, nothing else.`
          },
          {
            role: 'user',
            content: query
          }
        ],
        temperature: 0.3,
        max_tokens: 50
      })
    });
    
    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      return null;
    }
    
    const suggestedCmd = data.choices[0].message.content.trim().toLowerCase();
    
    return commands.find(cmd => cmd.command.toLowerCase() === suggestedCmd);
  } catch (error) {
    // OpenAI hatası - sadece local AI kullan
    return null;
  }
}

// Komut ekle
app.post('/api/commands', (req, res) => {
  try {
    const newCommand = req.body;
    
    // ID oluştur (mevcut max ID + 1)
    const maxId = commands.length > 0 ? Math.max(...commands.map(c => c.id)) : 0;
    newCommand.id = maxId + 1;
    
    // Ekle
    commands.push(newCommand);
    
    // Dosyaya kaydet
    fs.writeFileSync('./commands.json', JSON.stringify(commands, null, 2), 'utf8');
    
    res.json({ success: true, command: newCommand });
  } catch (error) {
    console.error('Add command error:', error);
    res.status(500).json({ error: 'Komut eklenemedi' });
  }
});

// Komut güncelle
app.put('/api/commands/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updatedCommand = req.body;
    
    const index = commands.findIndex(c => c.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Komut bulunamadı' });
    }
    
    // Güncelle (ID'yi koru)
    updatedCommand.id = id;
    commands[index] = updatedCommand;
    
    // Dosyaya kaydet
    fs.writeFileSync('./commands.json', JSON.stringify(commands, null, 2), 'utf8');
    
    res.json({ success: true, command: updatedCommand });
  } catch (error) {
    console.error('Update command error:', error);
    res.status(500).json({ error: 'Komut güncellenemedi' });
  }
});

// Komut sil
app.delete('/api/commands/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    const index = commands.findIndex(c => c.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Komut bulunamadı' });
    }
    
    // Sil
    commands.splice(index, 1);
    
    // Dosyaya kaydet
    fs.writeFileSync('./commands.json', JSON.stringify(commands, null, 2), 'utf8');
    
    res.json({ success: true, id });
  } catch (error) {
    console.error('Delete command error:', error);
    res.status(500).json({ error: 'Komut silinemedi' });
  }
});

// Natural language to command with AI
app.post('/api/suggest', async (req, res) => {
  const { text, lang } = req.body;
  
  console.log(`[AI Suggest] Request received - Text: "${text}", Lang: ${lang}`);
  
  if (!text || text.trim().length === 0) {
    console.log('[AI Suggest] Empty text, returning empty array');
    return res.json([]);
  }
  
  try {
    // Smart local suggestions (her zaman çalışır)
    console.log('[AI Suggest] Getting local suggestions...');
    const localSuggestions = getSmartSuggestions(text, lang, commands);
    console.log(`[AI Suggest] Found ${localSuggestions.length} local suggestions`);
    
    // OpenAI API varsa dene
    if (OPENAI_API_KEY) {
      console.log('[AI Suggest] OpenAI API key found, trying OpenAI...');
      try {
        const openAISuggestion = await getOpenAISuggestion(text, lang, commands);
        
        // OpenAI önerisini en üste ekle
        if (openAISuggestion && !localSuggestions.find(s => s.id === openAISuggestion.id)) {
          localSuggestions.unshift({ ...openAISuggestion, score: 200, reason: 'ai' });
          console.log('[AI Suggest] Added OpenAI suggestion');
        }
        
        // En iyi önerinin detaylı bilgisini getir (AI ile) - 5 saniye timeout
        if (localSuggestions.length > 0) {
          const topCommand = localSuggestions[0];
          console.log(`[AI Suggest] Getting AI details for: ${topCommand.command}`);
          
          // Timeout ile AI detay getir
          const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 5000));
          const aiDetailsPromise = getCommandDetailsFromAI(topCommand, lang);
          
          const aiDetails = await Promise.race([aiDetailsPromise, timeoutPromise]);
          
          if (aiDetails) {
            topCommand.aiDetails = aiDetails;
            console.log('[AI Suggest] AI details added successfully');
          } else {
            console.log('[AI Suggest] AI details timed out');
          }
        }
      } catch (openAIError) {
        // OpenAI hatası - sadece local suggestions kullan
        console.log('[AI Suggest] OpenAI error:', openAIError.message);
      }
    } else {
      console.log('[AI Suggest] No OpenAI API key, using local suggestions only');
    }
    
    const finalSuggestions = localSuggestions.slice(0, 5);
    console.log(`[AI Suggest] Returning ${finalSuggestions.length} suggestions`);
    res.json(finalSuggestions);
  } catch (error) {
    console.error('[AI Suggest] Error:', error);
    // Hata olsa bile boş array dön, crash yapma
    res.json([]);
  }
});

app.listen(PORT, () => {
  console.log(`🚀 CMD Assistant server running at http://localhost:${PORT}`);
  console.log(`📚 API endpoints ready!`);
  console.log(`🤖 AI Mode: ${OPENAI_API_KEY ? 'OpenAI Enabled' : 'Local Smart AI'}`);
});
