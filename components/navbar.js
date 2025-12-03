class CustomNavbar extends HTMLElement {
  connectedCallback() {
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        nav {
          background: rgba(15, 23, 42, 0.8);
          backdrop-filter: blur(10px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        
        .nav-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 1rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .logo {
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 1.5rem;
          background: linear-gradient(to right, #3b82f6, #8b5cf6);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          display: flex;
          align-items: center;
        }
        
        .logo-icon {
          margin-right: 0.5rem;
        }
        
        .nav-links {
          display: flex;
          gap: 2rem;
        }
        
        .nav-link {
          color: rgba(255, 255, 255, 0.8);
          transition: all 0.3s ease;
          font-weight: 500;
          display: flex;
          align-items: center;
        }
        
        .nav-link:hover {
          color: white;
        }
        
        .nav-link i {
          margin-right: 0.5rem;
        }
        
        @media (max-width: 768px) {
          .nav-container {
            padding: 1rem;
          }
          
          .nav-links {
            display: none;
          }
        }
      </style>
      <nav>
        <div class="nav-container">
          <a href="#" class="logo">
            <i data-feather="activity" class="logo-icon"></i>
            XAI Explorer
          </a>
          <div class="nav-links">
            <a href="#main-content" class="nav-link">
              <i data-feather="home"></i>
              Home
            </a>
            <a href="#" class="nav-link">
              <i data-feather="book"></i>
              Documentation
            </a>
            <a href="#" class="nav-link">
              <i data-feather="github"></i>
              GitHub
            </a>
          </div>
        </div>
      </nav>
    `;
  }
}

customElements.define('custom-navbar', CustomNavbar);