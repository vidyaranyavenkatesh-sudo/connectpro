export const exportResumePDF = (profile, posts = []) => {
  const content = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${profile.displayName || 'Resume'} - ConnectPro</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #191919; padding: 48px; max-width: 820px; margin: 0 auto; line-height: 1.6; background: white; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 3px solid #0A66C2; }
    .name { font-size: 34px; font-weight: 800; color: #191919; letter-spacing: -1px; }
    .headline { font-size: 17px; color: #0A66C2; margin-top: 6px; font-weight: 500; }
    .header-right { text-align: right; font-size: 13px; color: #555; display: flex; flex-direction: column; gap: 4px; }
    .section { margin-bottom: 28px; }
    .section-title { font-size: 13px; font-weight: 800; color: #0A66C2; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 14px; padding-bottom: 6px; border-bottom: 1px solid #E0DFDC; }
    .about-text { font-size: 14px; color: #444; line-height: 1.8; }
    .item { margin-bottom: 18px; }
    .item:last-child { margin-bottom: 0; }
    .item-header { display: flex; justify-content: space-between; align-items: flex-start; }
    .item-title { font-size: 15px; font-weight: 700; color: #191919; }
    .item-date { font-size: 12px; color: #888; font-style: italic; }
    .item-sub { font-size: 13px; color: #555; margin-top: 3px; }
    .item-desc { font-size: 13px; color: #444; margin-top: 8px; line-height: 1.7; }
    .skills-wrap { display: flex; flex-wrap: wrap; gap: 8px; }
    .skill { padding: 5px 14px; background: #EAF4FF; color: #0A66C2; border-radius: 99px; font-size: 12px; font-weight: 600; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #E0DFDC; display: flex; justify-content: space-between; font-size: 11px; color: #aaa; }
    .badge { display: inline-block; padding: 3px 10px; background: #FFF8E1; color: #b45309; border-radius: 99px; font-size: 11px; font-weight: 600; margin-left: 8px; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="name">
        ${profile.displayName || 'Your Name'}
        ${profile.badges?.map(b => `<span class="badge">🏆 ${b}</span>`).join('') || ''}
      </div>
      ${profile.headline ? `<div class="headline">${profile.headline}</div>` : ''}
    </div>
    <div class="header-right">
      ${profile.location ? `<div>📍 ${profile.location}</div>` : ''}
      ${profile.website ? `<div>🔗 ${profile.website}</div>` : ''}
      ${profile.openToWork ? `<div style="color:#057642;font-weight:700">🟢 Open to Work</div>` : ''}
    </div>
  </div>

  ${profile.about ? `
  <div class="section">
    <div class="section-title">About</div>
    <p class="about-text">${profile.about}</p>
  </div>` : ''}

  ${profile.experience?.length ? `
  <div class="section">
    <div class="section-title">Experience</div>
    ${profile.experience.map(exp => `
      <div class="item">
        <div class="item-header">
          <div class="item-title">${exp.title}</div>
          <div class="item-date">${exp.startDate || ''} — ${exp.current ? 'Present' : (exp.endDate || '')}</div>
        </div>
        <div class="item-sub">${exp.company || ''}${exp.location ? ' · ' + exp.location : ''}</div>
        ${exp.description ? `<div class="item-desc">${exp.description}</div>` : ''}
      </div>
    `).join('')}
  </div>` : ''}

  ${profile.education?.length ? `
  <div class="section">
    <div class="section-title">Education</div>
    ${profile.education.map(edu => `
      <div class="item">
        <div class="item-title">${edu.school || ''}</div>
        <div class="item-sub">${edu.degree || ''}${edu.field ? ' · ' + edu.field : ''}</div>
      </div>
    `).join('')}
  </div>` : ''}

  ${profile.skills?.length ? `
  <div class="section">
    <div class="section-title">Skills</div>
    <div class="skills-wrap">
      ${profile.skills.map(s => `<span class="skill">${s}</span>`).join('')}
    </div>
  </div>` : ''}

  <div class="footer">
    <span>Generated from ConnectPro</span>
    <span>${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
  </div>
</body>
</html>`;

  const blob = new Blob([content], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (win) {
    setTimeout(() => {
      win.print();
      URL.revokeObjectURL(url);
    }, 800);
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${profile.displayName || 'resume'}-connectpro.html`;
    a.click();
    URL.revokeObjectURL(url);
  }
};