// Mock API service for frontend-only testing
// This simulates the backend API responses

let mockUsers: any[] = [];
let mockProjectsData: any[] = [];
let mockScenesData: any[] = [];
let mockElementsData: any[] = [];
let mockCharactersData: any[] = [];
let mockLocationsData: any[] = [];
let mockIndexCardsData: any[] = [];
let mockNotesData: any[] = [];
let mockSynopsesData: any[] = [];
let mockProductionTagsData: any[] = [];
let mockProjectVersionsData: any[] = [];
let mockBeatBoardsData: any[] = [];
let mockBeatColumnsData: any[] = [];
let mockBeatsData: any[] = [];

let currentUserId: number | null = null;
let projectIdCounter = 1;
let sceneIdCounter = 1;
let elementIdCounter = 1;
let characterIdCounter = 1;
let locationIdCounter = 1;
let indexCardIdCounter = 1;
let noteIdCounter = 1;
let synopsisIdCounter = 1;
let productionTagIdCounter = 1;
let projectVersionIdCounter = 1;
let beatBoardIdCounter = 1;
let beatColumnIdCounter = 1;
let beatIdCounter = 1;
let storyboardIdCounter = 1;

// Simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const mockAuth = {
  register: async (data: { username: string; email: string; password: string }) => {
    await delay(500);
    const user = {
      id: mockUsers.length + 1,
      username: data.username,
      email: data.email,
    };
    mockUsers.push({ ...user, password: data.password });
    currentUserId = user.id;
    const token = `mock-token-${user.id}`;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('isGuest', 'false');
    return { token, user };
  },

  login: async (data: { username: string; password: string }) => {
    await delay(500);
    const user = mockUsers.find(u => u.username === data.username && u.password === data.password);
    if (!user) {
      throw new Error('Invalid credentials');
    }
    currentUserId = user.id;
    const token = `mock-token-${user.id}`;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify({ id: user.id, username: user.username, email: user.email }));
    localStorage.setItem('isGuest', 'false');
    return { token, user: { id: user.id, username: user.username, email: user.email } };
  },

  loginAsGuest: async () => {
    await delay(300);
    const guestId = 999999; // Special ID for guest users
    currentUserId = guestId;
    const token = 'mock-token-guest';
    const user = {
      id: guestId,
      username: 'Guest',
      email: 'guest@example.com',
    };
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('isGuest', 'true');
    return { token, user };
  },
};

export const mockProjects = {
  getAll: async () => {
    await delay(300);
    return mockProjectsData.filter(p => p.user_id === currentUserId);
  },

  get: async (id: number) => {
    await delay(200);
    const project = mockProjectsData.find(p => p.id === id && p.user_id === currentUserId);
    if (!project) throw new Error('Project not found');
    return project;
  },

  create: async (data: { title: string; description?: string }) => {
    await delay(400);
    const project = {
      id: projectIdCounter++,
      user_id: currentUserId!,
      title: data.title,
      description: data.description || undefined,
      version: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockProjectsData.push(project);
    return project;
  },

  update: async (id: number, data: { title?: string; description?: string }) => {
    await delay(300);
    const project = mockProjectsData.find(p => p.id === id && p.user_id === currentUserId);
    if (!project) throw new Error('Project not found');
    const updateData: any = { ...data, updated_at: new Date().toISOString() };
    if (updateData.description === null) {
      updateData.description = undefined;
    }
    Object.assign(project, updateData);
    return { ...project, description: project.description || undefined };
  },

  delete: async (id: number) => {
    await delay(300);
    const index = mockProjectsData.findIndex(p => p.id === id && p.user_id === currentUserId);
    if (index === -1) throw new Error('Project not found');
    mockProjectsData.splice(index, 1);
    // Also delete related scenes and elements
    mockScenesData = mockScenesData.filter(s => s.project_id !== id);
    mockElementsData = mockElementsData.filter(e => {
      const scene = mockScenesData.find(s => s.id === e.scene_id);
      return scene && scene.project_id !== id;
    });
  },
};

export const mockScenes = {
  getAll: async (projectId: number) => {
    await delay(200);
    return mockScenesData.filter(s => s.project_id === projectId).sort((a, b) => a.order_index - b.order_index);
  },

  get: async (projectId: number, sceneId: number) => {
    await delay(200);
    const scene = mockScenesData.find(s => s.id === sceneId && s.project_id === projectId);
    if (!scene) throw new Error('Scene not found');
    return scene;
  },

  create: async (projectId: number, data: any) => {
    await delay(300);
    const maxOrder = Math.max(0, ...mockScenesData.filter(s => s.project_id === projectId).map(s => s.order_index));
    const scene = {
      id: sceneIdCounter++,
      project_id: projectId,
      order_index: data.order_index !== undefined ? data.order_index : maxOrder + 1,
      intro_type: data.intro_type || null,
      location_id: data.location_id || null,
      time_type: data.time_type || null,
      heading_text: data.heading_text || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockScenesData.push(scene);
    
    // Auto-extract location
    if (scene.heading_text && !scene.location_id) {
      const headingUpper = scene.heading_text.toUpperCase();
      const match = headingUpper.match(/^(INT\.|EXT\.|INT\.\/EXT\.)\s+(.+?)(\s+-\s+|$)/);
      if (match && match[2]) {
        const locationName = match[2].trim();
        let location = mockLocationsData.find(l => l.name.toUpperCase() === locationName.toUpperCase() && l.project_id === projectId);
        if (!location) {
          location = {
            id: locationIdCounter++,
            project_id: projectId,
            name: locationName,
            description: null,
            scene_count: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          mockLocationsData.push(location);
        }
        scene.location_id = location.id;
        location.scene_count = mockScenesData.filter(s => s.location_id === location.id).length;
      }
    }
    
    return scene;
  },

  update: async (projectId: number, sceneId: number, data: any) => {
    await delay(300);
    const scene = mockScenesData.find(s => s.id === sceneId && s.project_id === projectId);
    if (!scene) throw new Error('Scene not found');
    Object.assign(scene, data, { updated_at: new Date().toISOString() });
    return scene;
  },

  delete: async (projectId: number, sceneId: number) => {
    await delay(300);
    const index = mockScenesData.findIndex(s => s.id === sceneId && s.project_id === projectId);
    if (index === -1) throw new Error('Scene not found');
    mockScenesData.splice(index, 1);
    mockElementsData = mockElementsData.filter(e => e.scene_id !== sceneId);
  },
};

export const mockElements = {
  getAll: async (projectId: number, sceneId: number) => {
    await delay(200);
    return mockElementsData.filter(e => e.scene_id === sceneId).sort((a, b) => a.order_index - b.order_index);
  },

  get: async (projectId: number, sceneId: number, elementId: number) => {
    await delay(200);
    const element = mockElementsData.find(e => e.id === elementId && e.scene_id === sceneId);
    if (!element) throw new Error('Element not found');
    return element;
  },

  create: async (projectId: number, sceneId: number, data: any) => {
    await delay(300);
    const maxOrder = Math.max(-1, ...mockElementsData.filter(e => e.scene_id === sceneId).map(e => e.order_index));
    const element = {
      id: elementIdCounter++,
      scene_id: sceneId,
      order_index: data.order_index !== undefined ? data.order_index : maxOrder + 1,
      type: data.type,
      content: data.content,
      character_id: data.character_id || null,
      parenthetical: data.parenthetical || null,
      extension: data.extension || null,
      transition: data.transition || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockElementsData.push(element);
    
    // Auto-extract character
    if (element.type === 'CHARACTER' && !element.character_id) {
      const characterName = element.content.trim();
      let character = mockCharactersData.find(c => c.name.toUpperCase() === characterName.toUpperCase() && c.project_id === projectId);
      if (!character) {
        character = {
          id: characterIdCounter++,
          project_id: projectId,
          name: characterName,
          description: null,
          first_appearance_scene_id: sceneId,
          line_count: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        mockCharactersData.push(character);
      }
      element.character_id = character.id;
    }
    
    // Update character line count
    if (element.type === 'DIALOGUE' && element.character_id) {
      const character = mockCharactersData.find(c => c.id === element.character_id);
      if (character) {
        character.line_count = mockElementsData.filter(e => e.character_id === character.id && e.type === 'DIALOGUE').length;
      }
    }
    
    return element;
  },

  update: async (projectId: number, sceneId: number, elementId: number, data: any) => {
    await delay(300);
    const element = mockElementsData.find(e => e.id === elementId && e.scene_id === sceneId);
    if (!element) throw new Error('Element not found');
    Object.assign(element, data, { updated_at: new Date().toISOString() });
    return element;
  },

  delete: async (projectId: number, sceneId: number, elementId: number) => {
    await delay(300);
    const index = mockElementsData.findIndex(e => e.id === elementId && e.scene_id === sceneId);
    if (index === -1) throw new Error('Element not found');
    mockElementsData.splice(index, 1);
  },
};

export const mockBreakdowns = {
  getCharacters: async (projectId: number) => {
    await delay(200);
    return mockCharactersData.filter(c => c.project_id === projectId).map(c => ({
      ...c,
      description: c.description ?? undefined,
      dialogue_count: mockElementsData.filter(e => e.character_id === c.id && e.type === 'DIALOGUE').length,
    }));
  },

  createCharacter: async (projectId: number, data: { name: string; description?: string }) => {
    await delay(300);
    
    // Check if character already exists
    const existing = mockCharactersData.find(c => 
      c.project_id === projectId && c.name.toUpperCase() === data.name.trim().toUpperCase()
    );
    
    if (existing) {
      throw new Error('Character with this name already exists');
    }
    
    const character = {
      id: characterIdCounter++,
      project_id: projectId,
      name: data.name.trim(),
      description: data.description?.trim() || null,
      first_appearance_scene_id: null,
      line_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    mockCharactersData.push(character);
    
    return {
      ...character,
      description: character.description ?? undefined,
      first_appearance_scene_id: character.first_appearance_scene_id ?? undefined,
      dialogue_count: 0,
    };
  },

  getLocations: async (projectId: number) => {
    await delay(200);
    return mockLocationsData.filter(l => l.project_id === projectId);
  },

  getOther: async (projectId: number) => {
    await delay(200);
    const projectScenes = mockScenesData.filter(s => s.project_id === projectId);
    const projectElements = mockElementsData.filter(e => {
      const scene = mockScenesData.find(s => s.id === e.scene_id);
      return scene && scene.project_id === projectId;
    });

    const introTypes: any = {};
    projectScenes.forEach(s => {
      if (s.intro_type) {
        introTypes[s.intro_type] = (introTypes[s.intro_type] || 0) + 1;
      }
    });

    const timeTypes: any = {};
    projectScenes.forEach(s => {
      if (s.time_type) {
        timeTypes[s.time_type] = (timeTypes[s.time_type] || 0) + 1;
      }
    });

    const transitions: any = {};
    projectElements.forEach(e => {
      if (e.transition) {
        transitions[e.transition] = (transitions[e.transition] || 0) + 1;
      }
    });

    const extensions: any = {};
    projectElements.forEach(e => {
      if (e.extension) {
        extensions[e.extension] = (extensions[e.extension] || 0) + 1;
      }
    });

    return {
      intro_types: Object.entries(introTypes).map(([type, count]) => ({ intro_type: type, count: count as number })),
      time_types: Object.entries(timeTypes).map(([type, count]) => ({ time_type: type, count: count as number })),
      transitions: Object.entries(transitions).map(([transition, count]) => ({ transition, count: count as number })),
      extensions: Object.entries(extensions).map(([extension, count]) => ({ extension, count: count as number })),
    };
  },
};

// Index Cards Mock API
export const mockIndexCards = {
  getAll: async (projectId: number) => {
    await delay(200);
    return mockIndexCardsData.filter(c => c.project_id === projectId).sort((a, b) => a.order_index - b.order_index);
  },

  create: async (projectId: number, data: any) => {
    await delay(300);
    const maxOrder = Math.max(0, ...mockIndexCardsData.filter(c => c.project_id === projectId).map(c => c.order_index));
    const card = {
      id: indexCardIdCounter++,
      project_id: projectId,
      order_index: data.order_index !== undefined ? data.order_index : maxOrder + 1,
      title: data.title,
      content: data.content || undefined,
      linked_scene_id: data.linked_scene_id || undefined,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockIndexCardsData.push(card);
    return card;
  },

  update: async (projectId: number, id: number, data: any) => {
    await delay(300);
    const card = mockIndexCardsData.find(c => c.id === id && c.project_id === projectId);
    if (!card) throw new Error('Index card not found');
    Object.assign(card, data, { updated_at: new Date().toISOString() });
    return card;
  },

  delete: async (projectId: number, id: number) => {
    await delay(300);
    const index = mockIndexCardsData.findIndex(c => c.id === id && c.project_id === projectId);
    if (index === -1) throw new Error('Index card not found');
    mockIndexCardsData.splice(index, 1);
  },
};

// Notes Mock API
export const mockNotes = {
  getAll: async (projectId: number) => {
    await delay(200);
    return mockNotesData.filter(n => n.project_id === projectId).sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  },

  create: async (projectId: number, data: any) => {
    await delay(300);
    const note = {
      id: noteIdCounter++,
      project_id: projectId,
      element_id: data.element_id || undefined,
      scene_id: data.scene_id || undefined,
      content: data.content,
      is_highlight: data.is_highlight || false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockNotesData.push(note);
    return note;
  },

  update: async (projectId: number, id: number, data: any) => {
    await delay(300);
    const note = mockNotesData.find(n => n.id === id && n.project_id === projectId);
    if (!note) throw new Error('Note not found');
    Object.assign(note, data, { updated_at: new Date().toISOString() });
    return note;
  },

  delete: async (projectId: number, id: number) => {
    await delay(300);
    const index = mockNotesData.findIndex(n => n.id === id && n.project_id === projectId);
    if (index === -1) throw new Error('Note not found');
    mockNotesData.splice(index, 1);
  },
};

// Synopsis Mock API
export const mockSynopsis = {
  get: async (projectId: number) => {
    await delay(200);
    const synopsis = mockSynopsesData.find(s => s.project_id === projectId);
    return synopsis || null;
  },

  createOrUpdate: async (projectId: number, data: any) => {
    await delay(300);
    const existing = mockSynopsesData.find(s => s.project_id === projectId);
    if (existing) {
      Object.assign(existing, data, { updated_at: new Date().toISOString() });
      return existing;
    } else {
      const synopsis = {
        id: synopsisIdCounter++,
        project_id: projectId,
        logline: data.logline || undefined,
        full_synopsis: data.full_synopsis || undefined,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      mockSynopsesData.push(synopsis);
      return synopsis;
    }
  },
};

// Initialize guest state from localStorage on page load
export const initGuestState = () => {
  const storedIsGuest = localStorage.getItem('isGuest');
  const storedUser = localStorage.getItem('user');
  const storedToken = localStorage.getItem('token');
  
  if (storedIsGuest === 'true' && storedUser && storedToken) {
    try {
      const user = JSON.parse(storedUser);
      currentUserId = user.id;
    } catch (e) {
      // Invalid stored data, clear it
      localStorage.removeItem('isGuest');
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    }
  }
};

// Initialize with demo data if needed
export const initDemoData = () => {
  if (mockProjectsData.length === 0 && currentUserId) {
    const demoProject = {
      id: projectIdCounter++,
      user_id: currentUserId,
      title: 'Demo Screenplay',
      description: 'A sample screenplay to get you started',
      version: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockProjectsData.push(demoProject);
  }
};

// Production Tags Mock API
export const mockProductionTags = {
  getAll: async (projectId: number) => {
    await delay(200);
    return mockProductionTagsData.filter(t => t.project_id === projectId);
  },

  getByType: async (projectId: number, tagType: string) => {
    await delay(200);
    return mockProductionTagsData.filter(t => t.project_id === projectId && t.tag_type === tagType);
  },

  create: async (projectId: number, data: any) => {
    await delay(300);
    const tag = {
      id: productionTagIdCounter++,
      project_id: projectId,
      element_id: data.element_id || undefined,
      scene_id: data.scene_id || undefined,
      tag_type: data.tag_type,
      description: data.description,
      notes: data.notes || undefined,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockProductionTagsData.push(tag);
    return tag;
  },

  update: async (projectId: number, id: number, data: any) => {
    await delay(300);
    const tag = mockProductionTagsData.find(t => t.id === id && t.project_id === projectId);
    if (!tag) throw new Error('Production tag not found');
    Object.assign(tag, data, { updated_at: new Date().toISOString() });
    return tag;
  },

  delete: async (projectId: number, id: number) => {
    await delay(300);
    const index = mockProductionTagsData.findIndex(t => t.id === id && t.project_id === projectId);
    if (index === -1) throw new Error('Production tag not found');
    mockProductionTagsData.splice(index, 1);
  },
};

// Project Versions Mock API
export const mockProjectVersions = {
  getAll: async (projectId: number) => {
    await delay(200);
    return mockProjectVersionsData.filter(v => v.project_id === projectId).sort((a, b) => b.version_number - a.version_number);
  },

  get: async (projectId: number, versionNumber: number) => {
    await delay(200);
    const version = mockProjectVersionsData.find(v => v.project_id === projectId && v.version_number === versionNumber);
    if (!version) throw new Error('Version not found');
    return version;
  },

  create: async (projectId: number, data: any) => {
    await delay(300);
    const maxVersion = Math.max(0, ...mockProjectVersionsData.filter(v => v.project_id === projectId).map(v => v.version_number));
    const version = {
      id: projectVersionIdCounter++,
      project_id: projectId,
      version_number: maxVersion + 1,
      content: data.content,
      export_format: data.export_format || undefined,
      page_count: data.page_count || undefined,
      created_at: new Date().toISOString(),
    };
    mockProjectVersionsData.push(version);
    return version;
  },
};

// Beat Board Mock API
export const mockBeatBoard = {
  get: async (projectId: number) => {
    await delay(200);
    let board = mockBeatBoardsData.find(b => b.project_id === projectId);
    
    if (!board) {
      board = {
        id: beatBoardIdCounter++,
        project_id: projectId,
        name: 'Main Board',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      mockBeatBoardsData.push(board);
      
      // Create default columns
      const defaultColumns = [
        { name: 'Act 1', color: '#007bff' },
        { name: 'Act 2', color: '#28a745' },
        { name: 'Act 3', color: '#dc3545' },
      ];
      
      defaultColumns.forEach((col, index) => {
        const column = {
          id: beatColumnIdCounter++,
          beat_board_id: board.id,
          name: col.name,
          order_index: index,
          color: col.color,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        mockBeatColumnsData.push(column);
      });
    }
    
    const columns = mockBeatColumnsData
      .filter(c => c.beat_board_id === board.id)
      .sort((a, b) => a.order_index - b.order_index);
    
    const beats = mockBeatsData
      .filter(b => b.beat_board_id === board.id)
      .sort((a, b) => {
        if (a.column_id !== b.column_id) return a.column_id - b.column_id;
        return a.order_index - b.order_index;
      });
    
    return {
      board,
      columns,
      beats,
    };
  },

  createColumn: async (projectId: number, data: any) => {
    await delay(300);
    const board = mockBeatBoardsData.find(b => b.project_id === projectId);
    if (!board) throw new Error('Beat board not found');
    
    const maxOrder = Math.max(-1, ...mockBeatColumnsData.filter(c => c.beat_board_id === board.id).map(c => c.order_index));
    const column = {
      id: beatColumnIdCounter++,
      beat_board_id: board.id,
      name: data.name,
      order_index: data.order_index !== undefined ? data.order_index : maxOrder + 1,
      color: data.color || '#007bff',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockBeatColumnsData.push(column);
    return column;
  },

  updateColumn: async (projectId: number, id: number, data: any) => {
    await delay(300);
    const column = mockBeatColumnsData.find(c => c.id === id);
    if (!column) throw new Error('Beat column not found');
    Object.assign(column, data, { updated_at: new Date().toISOString() });
    return column;
  },

  deleteColumn: async (projectId: number, id: number) => {
    await delay(300);
    const index = mockBeatColumnsData.findIndex(c => c.id === id);
    if (index === -1) throw new Error('Beat column not found');
    mockBeatColumnsData.splice(index, 1);
    // Also delete beats in this column
    mockBeatsData = mockBeatsData.filter(b => b.column_id !== id);
  },

  createBeat: async (projectId: number, data: any) => {
    await delay(300);
    const board = mockBeatBoardsData.find(b => b.project_id === projectId);
    if (!board) throw new Error('Beat board not found');
    
    const maxOrder = Math.max(-1, ...mockBeatsData.filter(b => b.column_id === data.column_id).map(b => b.order_index));
    const beat = {
      id: beatIdCounter++,
      beat_board_id: board.id,
      column_id: data.column_id,
      title: data.title,
      description: data.description || undefined,
      color: data.color || '#ffffff',
      order_index: data.order_index !== undefined ? data.order_index : maxOrder + 1,
      linked_scene_id: data.linked_scene_id || undefined,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockBeatsData.push(beat);
    return beat;
  },

  updateBeat: async (projectId: number, id: number, data: any) => {
    await delay(300);
    const beat = mockBeatsData.find(b => b.id === id);
    if (!beat) throw new Error('Beat not found');
    Object.assign(beat, data, { updated_at: new Date().toISOString() });
    return beat;
  },

  deleteBeat: async (projectId: number, id: number) => {
    await delay(300);
    const index = mockBeatsData.findIndex(b => b.id === id);
    if (index === -1) throw new Error('Beat not found');
    mockBeatsData.splice(index, 1);
  },
};

let mockStoryboardsData: any[] = [];

// Storyboard Mock API
export const mockStoryboards = {
  getAll: async (projectId: number) => {
    await delay(200);
    return mockStoryboardsData.filter(s => s.project_id === projectId);
  },

  get: async (projectId: number, id: number) => {
    await delay(200);
    const storyboard = mockStoryboardsData.find(s => s.id === id && s.project_id === projectId);
    if (!storyboard) throw new Error('Storyboard not found');
    return storyboard;
  },

  create: async (projectId: number, data: any) => {
    await delay(300);
    const storyboard = {
      id: storyboardIdCounter++,
      project_id: projectId,
      scene_id: data.scene_id || undefined,
      description: data.description,
      image_url: data.image_url || undefined,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockStoryboardsData.push(storyboard);
    return storyboard;
  },

  update: async (projectId: number, id: number, data: any) => {
    await delay(300);
    const storyboard = mockStoryboardsData.find(s => s.id === id && s.project_id === projectId);
    if (!storyboard) throw new Error('Storyboard not found');
    Object.assign(storyboard, data, { updated_at: new Date().toISOString() });
    return storyboard;
  },

  delete: async (projectId: number, id: number) => {
    await delay(300);
    const index = mockStoryboardsData.findIndex(s => s.id === id && s.project_id === projectId);
    if (index === -1) throw new Error('Storyboard not found');
    mockStoryboardsData.splice(index, 1);
  },

  generateImage: async (description: string) => {
    await delay(2000); // Simulate API call delay
    // Return a placeholder image URL
    return {
      image_url: `https://via.placeholder.com/512x512?text=${encodeURIComponent(description.substring(0, 20))}`
    };
  },
};

// Initialize on module load
if (typeof window !== 'undefined') {
  initGuestState();
}

