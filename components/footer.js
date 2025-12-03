class CustomFooter extends HTMLElement {
  connectedCallback() {
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        footer {
          background: rgba(15, 23, 42, 0.8);
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          padding: 1.5rem 0;
          color: #fff;
          font-family: 'Orbitron', sans-serif;
        }

        .footer-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 2rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.8rem;
        }

        .social-links {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 1.2rem;
        }

        .social-links a {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.08);
          transition: all 0.3s ease;
        }

        .social-links a:hover {
          background: rgba(255, 255, 255, 0.2);
          transform: scale(1.1);
        }

        .social-links svg {
          width: 20px;
          height: 20px;
          fill: #fff;
        }

        .footer-bottom {
          font-size: 0.9rem;
          color: rgba(255, 255, 255, 0.6);
        }
      </style>

      <footer>
        <div class="footer-container">
          <div class="social-links">
            <a href="https://github.com/" target="_blank" aria-label="GitHub">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path d="M12 .5C5.37.5 0 5.87 0 12.47c0 5.29 3.438 9.773 8.205 11.367.6.113.82-.262.82-.582 
                0-.288-.01-1.05-.015-2.06-3.338.727-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 
                1.205.085 1.84 1.237 1.84 1.237 1.07 1.836 2.807 1.306 3.492.998.107-.79.42-1.306.763-1.606-2.665-.31-5.467-1.362-5.467-6.06 
                0-1.338.465-2.432 1.235-3.29-.123-.31-.536-1.557.117-3.245 0 0 1.01-.33 3.31 1.257a11.5 11.5 0 0 1 3.015-.406c1.02.005 
                2.045.137 3.015.406 2.3-1.587 3.31-1.257 3.31-1.257.653 1.688.24 2.935.118 3.245.77.858 1.235 1.952 1.235 3.29 
                0 4.71-2.807 5.745-5.48 6.05.432.373.816 1.102.816 2.222 0 1.605-.015 2.9-.015 3.293 
                0 .322.217.702.825.582C20.565 22.238 24 17.76 24 12.47 24 5.87 18.63.5 12 .5z"/>
              </svg>
            </a>
          </div>

          <div class="footer-bottom">
            © ${new Date().getFullYear()} All Rights Reserved.
          </div>
        </div>
      </footer>
    `;
  }
}

customElements.define('custom-footer', CustomFooter);
