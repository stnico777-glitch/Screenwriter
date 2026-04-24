import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProjects, createProject, deleteProject, Project } from '../services/projectService';
import { isGuest } from '../services/authService';
import TopNavigationBar from '../components/TopNavigationBar';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';

const Projects: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const navigate = useNavigate();

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const data = await getProjects();
      setProjects(data);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const newProject = await createProject({ title: title.trim(), description: description.trim() || undefined });
      setProjects([newProject, ...projects]);
      setTitle('');
      setDescription('');
      setShowCreateForm(false);
      navigate(`/editor/${newProject.id}`);
    } catch (error) {
      console.error('Failed to create project:', error);
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;

    try {
      await deleteProject(id);
      setProjects(projects.filter(p => p.id !== id));
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  };

  const guestMode = isGuest();
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: colors.bg,
      paddingTop: '56px'
    }}>
      {/* Top Navigation Bar */}
      <TopNavigationBar
        theme={theme}
        onThemeToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        guestMode={guestMode}
        isEditor={false}
      />

      <div style={{
        padding: '2rem',
        maxWidth: '1200px',
        margin: '0 auto'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem'
        }}>
          <div>
            <h1 style={{ 
              margin: 0,
              fontFamily: "'Oswald', 'Impact', 'Arial Black', sans-serif",
              fontSize: '32px',
              fontWeight: 700,
              letterSpacing: '-0.5px',
              color: colors.text,
              textTransform: 'uppercase'
            }}>
              My Projects
            </h1>
            {guestMode && (
              <div style={{
                marginTop: '0.5rem',
                padding: '0.5rem 1rem',
                backgroundColor: '#FFF3CD',
                border: '1px solid #FFC107',
                borderRadius: '4px',
                color: '#856404',
                fontSize: '0.875rem',
                display: 'inline-block',
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                ⚠️ Guest Mode
              </div>
            )}
          </div>
        </div>

        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          style={{
            marginBottom: '2rem',
            padding: '0.875rem 1.75rem',
            backgroundColor: sportsTheme.colors.primary.red,
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontFamily: sportsTheme.typography.header.fontFamily,
            transition: 'all 0.3s ease',
            boxShadow: '0 4px 12px rgba(200, 16, 46, 0.3)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 16px rgba(200, 16, 46, 0.4)';
            e.currentTarget.style.backgroundColor = '#B00E23';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(200, 16, 46, 0.3)';
            e.currentTarget.style.backgroundColor = sportsTheme.colors.primary.red;
          }}
        >
          + New Project
        </button>

        {/* Modal Overlay */}
        {showCreateForm && (
          <div
            onClick={() => {
              setShowCreateForm(false);
              setTitle('');
              setDescription('');
            }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              zIndex: 2000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
              animation: 'fadeIn 0.2s ease-out'
            }}
          >
            <form
              onSubmit={handleCreateProject}
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: colors.cardBg,
                padding: '2rem',
                borderRadius: '12px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                border: `1px solid ${colors.border}`,
                width: '100%',
                maxWidth: '500px',
                animation: 'slideUp 0.3s ease-out',
                position: 'relative'
              }}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setTitle('');
                  setDescription('');
                }}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  width: '32px',
                  height: '32px',
                  borderRadius: '6px',
                  border: `1px solid ${colors.border}`,
                  backgroundColor: 'transparent',
                  color: colors.textMuted,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  transition: 'all 0.2s ease',
                  fontFamily: 'Arial, sans-serif',
                  lineHeight: 1
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                  e.currentTarget.style.color = sportsTheme.colors.primary.red;
                  e.currentTarget.style.backgroundColor = isDark ? '#2A2A2A' : '#F5F5F5';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = colors.border;
                  e.currentTarget.style.color = colors.textMuted;
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                ×
              </button>

              {/* Form Header */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{
                  margin: 0,
                  fontSize: '24px',
                  fontWeight: 700,
                  color: colors.text,
                  fontFamily: sportsTheme.typography.header.fontFamily,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.5px'
                }}>
                  Create New Project
                </h2>
                <p style={{
                  margin: '0.5rem 0 0 0',
                  fontSize: '14px',
                  color: colors.textMuted,
                  fontFamily: "'Inter', 'Roboto', -apple-system, sans-serif"
                }}>
                  Start a new screenplay project
                </p>
              </div>

              {/* Form Fields */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.625rem', 
                  fontWeight: 600,
                  color: colors.text,
                  textTransform: 'uppercase',
                  fontSize: '11px',
                  letterSpacing: '0.5px',
                  fontFamily: sportsTheme.typography.header.fontFamily
                }}>
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="Enter project title"
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    border: `2px solid ${colors.border}`,
                    borderRadius: '6px',
                    fontSize: '15px',
                    backgroundColor: colors.bg,
                    color: colors.text,
                    fontFamily: "'Inter', 'Roboto', -apple-system, sans-serif",
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                    e.currentTarget.style.boxShadow = `0 0 0 3px ${sportsTheme.colors.primary.red}20`;
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = colors.border;
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.625rem', 
                  fontWeight: 600,
                  color: colors.text,
                  textTransform: 'uppercase',
                  fontSize: '11px',
                  letterSpacing: '0.5px',
                  fontFamily: sportsTheme.typography.header.fontFamily
                }}>
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional project description"
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    border: `2px solid ${colors.border}`,
                    borderRadius: '6px',
                    fontSize: '15px',
                    minHeight: '120px',
                    backgroundColor: colors.bg,
                    color: colors.text,
                    fontFamily: "'Inter', 'Roboto', -apple-system, sans-serif",
                    outline: 'none',
                    resize: 'vertical',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                    e.currentTarget.style.boxShadow = `0 0 0 3px ${sportsTheme.colors.primary.red}20`;
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = colors.border;
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* Form Actions */}
              <div style={{
                display: 'flex',
                gap: '0.75rem',
                justifyContent: 'flex-end'
              }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setTitle('');
                    setDescription('');
                  }}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'transparent',
                    color: colors.text,
                    border: `2px solid ${colors.border}`,
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    fontFamily: sportsTheme.typography.header.fontFamily,
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = colors.textMuted;
                    e.currentTarget.style.color = colors.textMuted;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = colors.border;
                    e.currentTarget.style.color = colors.text;
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!title.trim()}
                  style={{
                    padding: '0.75rem 1.75rem',
                    backgroundColor: title.trim() ? sportsTheme.colors.primary.red : colors.border,
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: title.trim() ? 'pointer' : 'not-allowed',
                    fontSize: '13px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    fontFamily: sportsTheme.typography.header.fontFamily,
                    transition: 'all 0.3s ease',
                    boxShadow: title.trim() ? '0 4px 12px rgba(200, 16, 46, 0.3)' : 'none',
                    opacity: title.trim() ? 1 : 0.6
                  }}
                  onMouseEnter={(e) => {
                    if (title.trim()) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(200, 16, 46, 0.4)';
                      e.currentTarget.style.backgroundColor = '#B00E23';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (title.trim()) {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(200, 16, 46, 0.3)';
                      e.currentTarget.style.backgroundColor = sportsTheme.colors.primary.red;
                    }
                  }}
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '1rem'
        }}>
          {projects.map((project) => (
            <div
              key={project.id}
              onClick={() => navigate(`/editor/${project.id}`)}
              style={{
                backgroundColor: colors.cardBg,
                padding: '1.5rem',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                border: `1px solid ${colors.border}`,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                e.currentTarget.style.borderColor = colors.active;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                e.currentTarget.style.borderColor = colors.border;
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '0.5rem'
              }}>
                <h3 style={{ 
                  margin: 0, 
                  fontSize: '20px',
                  fontWeight: 700,
                  color: colors.text,
                  fontFamily: "'Oswald', 'Impact', 'Arial Black', sans-serif",
                  letterSpacing: '-0.5px',
                  textTransform: 'uppercase'
                }}>
                  {project.title}
                </h3>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteProject(project.id);
                  }}
                  style={{
                    padding: '0.375rem 0.75rem',
                    backgroundColor: '#DC3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#C82333'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#DC3545'}
                >
                  Delete
                </button>
              </div>
              {project.description && (
                <p style={{ 
                  color: colors.textMuted, 
                  margin: '0.5rem 0',
                  fontSize: '14px',
                  lineHeight: '1.5'
                }}>
                  {project.description}
                </p>
              )}
              <div style={{ 
                color: colors.textMuted, 
                fontSize: '12px', 
                marginTop: '1rem',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontWeight: '500'
              }}>
                Updated: {new Date(project.updated_at).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>

        {projects.length === 0 && !showCreateForm && (
          <div style={{
            textAlign: 'center',
            padding: '3rem',
            color: colors.textMuted
          }}>
            <p style={{
              fontSize: '16px',
              fontFamily: "'Inter', 'Roboto', -apple-system, sans-serif"
            }}>
              No projects yet. Create your first project to get started!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Projects;

