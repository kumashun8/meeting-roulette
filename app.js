(() => {
  const STORAGE_KEY = "meeting-roulette-members";
  const COLORS = [
    "#e94560", "#533483", "#0f3460", "#16c79a",
    "#f5a623", "#7b68ee", "#00b894", "#fd79a8",
    "#6c5ce7", "#00cec9", "#e17055", "#a29bfe",
  ];

  const canvas = document.getElementById("rouletteCanvas");
  const ctx = canvas.getContext("2d");
  const spinBtn = document.getElementById("spinBtn");
  const memberInput = document.getElementById("memberInput");
  const addBtn = document.getElementById("addBtn");
  const memberList = document.getElementById("memberList");
  const resultEl = document.getElementById("result");
  const resultName = document.getElementById("resultName");
  const emptyMessage = document.getElementById("emptyMessage");

  let members = loadMembers();
  let spinning = false;
  let currentAngle = 0;

  function loadMembers() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  function saveMembers() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(members));
  }

  function addMember(name) {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (members.includes(trimmed)) return;
    members.push(trimmed);
    saveMembers();
    render();
  }

  function removeMember(index) {
    members.splice(index, 1);
    saveMembers();
    render();
  }

  function renderMemberList() {
    memberList.innerHTML = "";
    emptyMessage.classList.toggle("hidden", members.length > 0);

    members.forEach((name, i) => {
      const li = document.createElement("li");

      const span = document.createElement("span");
      span.className = "member-name";
      span.textContent = name;

      const colorDot = document.createElement("span");
      colorDot.style.cssText = `
        display:inline-block;width:10px;height:10px;border-radius:50%;
        background:${COLORS[i % COLORS.length]};margin-right:8px;flex-shrink:0;
      `;

      const left = document.createElement("span");
      left.style.display = "flex";
      left.style.alignItems = "center";
      left.appendChild(colorDot);
      left.appendChild(span);

      const delBtn = document.createElement("button");
      delBtn.className = "delete-btn";
      delBtn.textContent = "\u00d7";
      delBtn.addEventListener("click", () => removeMember(i));

      li.appendChild(left);
      li.appendChild(delBtn);
      memberList.appendChild(li);
    });
  }

  function drawWheel() {
    const size = canvas.width;
    const center = size / 2;
    const radius = center - 4;

    ctx.clearRect(0, 0, size, size);

    if (members.length === 0) {
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.1)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#666";
      ctx.font = "16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("メンバーを追加", center, center);
      return;
    }

    const sliceAngle = (Math.PI * 2) / members.length;

    members.forEach((name, i) => {
      const startAngle = currentAngle + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      // Slice
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fill();

      // Border
      ctx.strokeStyle = "rgba(0,0,0,0.3)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Text
      ctx.save();
      ctx.translate(center, center);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.fillStyle = "#fff";
      ctx.font = `bold ${members.length > 8 ? 12 : 14}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const textRadius = radius * 0.65;
      const displayName = name.length > 8 ? name.slice(0, 7) + "..." : name;
      ctx.fillText(displayName, textRadius, 0);
      ctx.restore();
    });

    // Center circle
    ctx.beginPath();
    ctx.arc(center, center, 20, 0, Math.PI * 2);
    ctx.fillStyle = "#1a1a2e";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function render() {
    renderMemberList();
    drawWheel();
    spinBtn.disabled = members.length < 2 || spinning;
  }

  function spin() {
    if (members.length < 2 || spinning) return;

    spinning = true;
    spinBtn.disabled = true;
    resultEl.classList.add("hidden");

    const totalRotation = Math.PI * 2 * (5 + Math.random() * 5);
    const duration = 4000;
    const startAngle = currentAngle;
    const startTime = performance.now();

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function animate(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutCubic(progress);

      currentAngle = startAngle + totalRotation * eased;
      drawWheel();

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        spinning = false;
        spinBtn.disabled = false;

        // Determine winner: the pointer is at the top (angle = -PI/2 from right = 3PI/2)
        const pointerAngle = Math.PI * 1.5;
        const normalizedAngle = ((pointerAngle - currentAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const sliceAngle = (Math.PI * 2) / members.length;
        const winnerIndex = Math.floor(normalizedAngle / sliceAngle) % members.length;

        resultName.textContent = members[winnerIndex];
        resultEl.classList.remove("hidden");
      }
    }

    requestAnimationFrame(animate);
  }

  // Event listeners
  spinBtn.addEventListener("click", spin);

  addBtn.addEventListener("click", () => {
    addMember(memberInput.value);
    memberInput.value = "";
    memberInput.focus();
  });

  memberInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      addMember(memberInput.value);
      memberInput.value = "";
    }
  });

  // Initial render
  render();
})();
