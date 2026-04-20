export default function ThumbnailPage() {
  return (
    <div
      style={{
        width: "1280px",
        height: "720px",
        position: "relative",
        overflow: "hidden",
        fontFamily: "'Inter', sans-serif",
        background: "linear-gradient(135deg, #0a0e1a 0%, #0d1130 40%, #110d26 70%, #0a0e1a 100%)",
      }}
    >
      {/* Grid overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(139, 92, 246, 0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(139, 92, 246, 0.06) 1px, transparent 1px)
          `,
          backgroundSize: "50px 50px",
        }}
      />

      {/* Purple glow orbs */}
      <div
        style={{
          position: "absolute",
          top: "-100px",
          right: "300px",
          width: "500px",
          height: "500px",
          background: "radial-gradient(circle, rgba(139, 92, 246, 0.25) 0%, transparent 70%)",
          borderRadius: "50%",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "-150px",
          left: "100px",
          width: "400px",
          height: "400px",
          background: "radial-gradient(circle, rgba(96, 165, 250, 0.15) 0%, transparent 70%)",
          borderRadius: "50%",
        }}
      />

      {/* Left side - Text content */}
      <div
        style={{
          position: "absolute",
          left: "80px",
          top: "50%",
          transform: "translateY(-50%)",
          width: "700px",
        }}
      >
        {/* Episode label */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "rgba(139, 92, 246, 0.15)",
            border: "1px solid rgba(139, 92, 246, 0.4)",
            borderRadius: "100px",
            padding: "6px 16px",
            marginBottom: "24px",
          }}
        >
          <div
            style={{
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              background: "#a78bfa",
            }}
          />
          <span
            style={{
              color: "#a78bfa",
              fontSize: "14px",
              fontWeight: "600",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            Episode 16
          </span>
        </div>

        {/* Main headline */}
        <div
          style={{
            fontSize: "62px",
            fontWeight: "900",
            lineHeight: "1.05",
            marginBottom: "28px",
          }}
        >
          <div style={{ color: "#f1f5f9" }}>I Built an</div>
          <div
            style={{
              background: "linear-gradient(135deg, #a78bfa, #60a5fa)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            AI Agent
          </div>
          <div style={{ color: "#f1f5f9" }}>to Apply to</div>
          <div style={{ color: "#f1f5f9" }}>
            Jobs For{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #a78bfa, #60a5fa)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Me
            </span>
          </div>
        </div>

        {/* Feature badges */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "32px" }}>
          {[
            { label: "Claude AI", color: "#a78bfa" },
            { label: "ATS Scoring", color: "#60a5fa" },
            { label: "LinkedIn Scraper", color: "#34d399" },
            { label: "Resume Match", color: "#f472b6" },
          ].map(({ label, color }) => (
            <div
              key={label}
              style={{
                background: `${color}18`,
                border: `1px solid ${color}40`,
                borderRadius: "8px",
                padding: "8px 16px",
                color,
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Channel branding */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, #a78bfa, #60a5fa)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "18px",
              fontWeight: "900",
              color: "white",
            }}
          >
            A
          </div>
          <div>
            <div style={{ color: "#f1f5f9", fontSize: "16px", fontWeight: "700" }}>Aspyre with Abhijay</div>
            <div style={{ color: "#94a3b8", fontSize: "13px" }}>youtube.com/@aspyrewithabhijay</div>
          </div>
        </div>
      </div>

      {/* Right side - Photo with glow */}
      <div
        style={{
          position: "absolute",
          right: "0",
          bottom: "0",
          width: "440px",
          height: "620px",
        }}
      >
        {/* Glow behind photo */}
        <div
          style={{
            position: "absolute",
            inset: "-40px",
            background: "radial-gradient(circle at center, rgba(139, 92, 246, 0.4) 0%, transparent 65%)",
            filter: "blur(30px)",
          }}
        />
        <img
          src="/images/abhi.jpeg"
          alt="Abhijay"
          style={{
            position: "absolute",
            bottom: 0,
            right: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "top center",
          }}
        />
        {/* Edge fade */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(to right, #0a0e1a 0%, transparent 30%, transparent 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(to top, #0a0e1a 0%, transparent 20%)",
          }}
        />
      </div>
    </div>
  );
}
