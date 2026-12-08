const params = new URLSearchParams(window.location.search);
let sheet_id = params.get("sheet_id");

if (sheet_id === null) {
  sheet_id = "new";
}

console.log("Current sheet ID:", sheet_id);
let user;
let sheet_entry_list = [];
let type;

game_system = document.getElementById("sheet_type");
dnd_sheet = document.getElementById("DnD_sheet");
// cyberpunk_sheet = document.getElementById("cyberpunk_sheet");
// pathfinder_sheet = document.getElementById("pathfinder_sheet");

let current_sheet;
save_button = document.getElementById("save");
skills_list = document.getElementById("skills_list");
saves_list = document.getElementById("saves_list");
skills = skills_list.querySelectorAll("button.skill");
skills.forEach(create_skill);
saves = saves_list.querySelectorAll("button.skill");
saves.forEach(create_skill);

const tabs = [
  { label: "Inventory", type: "item" },
  { label: "Feats", type: "feat" },
  { label: "Spells", type: "spell"}
];


function hide_sheet() {
  dnd_sheet.style.display = "none";
  // cyberpunk_sheet.style.display = "none";
  // pathfinder_sheet.style.display = "none";
}

function set_sheet(event) {
  if (game_system.value == "DnD") {
    dnd_sheet.style.display = "block";
    current_sheet = dnd_sheet;
  }
  if (game_system.value == "Null") {
    hide_sheet();
    current_sheet = "No sheet";
  }
  /*
  * if (game_system.value == "Cyberpunk") {
  *   cyberpunk_sheet.style.display = "block";
  * }
  * if (game_system.value == "Pathfinders") {
  *   pathfinder_sheet.style.display = "block";
  * }
  */
}


function create_skill(skill) {
    skill.type = "button";

    skill.addEventListener("click", (event) => {
        event.preventDefault();

        let currentStage = parseInt(skill.dataset.stage, 10) || 0;
        let nextStage = (currentStage + 1) % 3;

        setSkillStage(skill, nextStage);
    });
}



function setSkillStage(skill, stage) {
    skill.dataset.stage = stage;
    skill.setAttribute("aria-pressed", stage > 0 ? "true" : "false");

    const card = skill.closest(".skill-card");

    if (card) {
        card.classList.toggle("selected", Number(stage) > 0);
        card.classList.toggle("mastered", Number(stage) === 2);
    }
}


async function save_sheet() {
  let sheet_name = document.getElementById("name").value;
  let sheet_type = game_system.value;
  let form = current_sheet;
  let formData = new FormData(form);
  let data = Object.fromEntries(formData);
  let profData = {};

  form.querySelectorAll(".skill").forEach(button => {
    profData[button.name] = button.dataset.stage;
  });

  const packet = {
    sheet_id : sheet_id,
    user_id: user,
    name: sheet_name,
    type: sheet_type,
    basic_stats: data,
    skill_stats: profData,
    entry_data: sheet_entry_list
  };

  const response = await fetch("http://localhost:5000/save_sheet", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(packet)
  })
  .then(response => {
      console.log("status:", response.status);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.json();
  })
  .then(data => {
      console.log("Saved", data);
      sheet_id = data.sheet_id;
  })
  .catch(error => {
      console.error("Failed:", error);
  });
}


game_system.addEventListener("change", set_sheet);
save.addEventListener("click", () => {
  if (!document.getElementById("required").reportValidity()) {
    return;
  }
  save_sheet();
});

document.addEventListener("DOMContentLoaded", () => {
  if (sheet_id !== "new") {
    requestSheet(sheet_id);
  }
});

async function requestSheet(sheet_id) {
  try {
    const response = await fetch(
      `http://localhost:5000/get_sheet/${encodeURIComponent(sheet_id)}`,
      {
        method: "GET",
        credentials: "include"
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || `HTTP ${response.status}`);
    }

    populateSheet(result.sheet);
  }
  catch (error) {
    console.error("Failed to load sheet:", error);
  }
}

function populateSheet(sheet) {
  sheet_id = sheet.sheet_id;

  const savedData = sheet.data;
  const textInputs = savedData.basic_stats || {};
  const buttonStates = savedData.skill_stats || {};
  sheet_entry_list = savedData.entry_data || [];

  document.getElementById("name").value = savedData.name;
  document.getElementById("sheet_type").value = savedData.type;

  for (const [inputName, value] of Object.entries(textInputs)) {
    const input = document.querySelector(
      `[name="${CSS.escape(inputName)}"]`
    );
    
    if (input) {
      input.value = value;
    }
  }

  for (const [buttonName, stage] of Object.entries(buttonStates)) {
    const button = document.querySelector(
      `[name="${CSS.escape(buttonName)}"]`
    );

    if (button) {
      setSkillStage(button, stage);
    }
  }
  set_sheet();
}

document.querySelectorAll(".tab_button").forEach(button => {
  button.addEventListener("click", async (e) => {
    
    e.preventDefault();
    type = button.dataset.type;

    // Calls backend to retrieve list of all entries for each type
    const response = await fetch(`http://localhost:5000/entries/${type}`,
      {
        method: "GET",
        credentials: "include"
      }
    );
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.message || `HTTP ${response.status}`);
    }
    entries = result.entries;
    renderEntries(entries);
  });
});

async function refresh_entries() {
  try {
    const response = await fetch(`http://localhost:5000/entries/${type}`,
      {
        method: "GET",
        credentials: "include"
      }
    );
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.message || `HTTP ${response.status}`);
    }
    entries = result.entries;
    renderEntries(entries);
  }
  catch (error) {
    console.error("Failed to refresh entries:", error);
  }
}

async function get_entry_list() {
  try {
    const response = await fetch(`http://localhost:5000/entries/%`, 
      {
        method: "GET",
        credentials: "include"
      }
    );
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || `HTTP ${response.status}`);
    }
    return result.entries;
  }
  catch (error) {
    console.error("Failed to get entry list:", error);
    return None;
  }
}

function renderEntries(entries) {
  const content = document.getElementById("tab_content");

  content.innerHTML = "";

  entries.forEach(entry => {
    if (sheet_entry_list.includes(`${entry.entry_id}`)) {
      content.insertAdjacentHTML("beforeend", `
       <div class="entry_card" data-id="${entry.entry_id}">
        <button class="toggle_description">${entry.name}</button>
        <div class="description" hidden>${entry.description}</div>
        <button class="remove_from_sheet">X</button>
       </div>
      `);
    }
  });
  content.insertAdjacentHTML("beforeend", `
    <button class="sideboard_toggle">Add+</button>`);
}

document.addEventListener("click", async(e) => {
  e.preventDefault();
  if (e.target.classList.contains("remove_from_sheet")) {
    const entry_div = event.target.closest(".entry_card");
    const entry_id = entry_div.dataset.id;
    entry_div.remove();
    sheet_entry_list = sheet_entry_list.filter(id => id != entry_id);
    refresh_entries();
  }
});

document.addEventListener("click", async(e) => {
  if (event.target.classList.contains("toggle_description")) {
    const entry_div = event.target.closest(".entry_card");
    const description_div = entry_div.querySelector(".description");
    description_div.hidden = !description_div.hidden;
  }
})

document.addEventListener("click", async(e) => {
  if (!e.target.classList.contains("entry_card")) return;

  e.preventDefault();

  const id = e.target.dataset.id;
  const response = await fetch(`http://localhost:5000/entry/${id}`);
  const data = await response.json();

  // displayEntry(data);
});

document.addEventListener("click", async(e) => {
  if (!e.target.classList.contains("sideboard_toggle")) return;
  e.preventDefault();
  sideboard = document.querySelector(".sideboard_right");
  sideboard.hidden = !sideboard.hidden;
  
});

async function build_sideboard(){
  sideboard = document.querySelector(".sideboard_right");
  sideboard.innerHTML = `
        <button class="create_new_entry">New+</button>
        <div class="entry_container"></div>
        `;
  

  document.addEventListener("click", async(e) => {
    if (e.target.classList.contains("create_new_entry")) {
      document.querySelector(".entry_model").style.display = "block";
    }
  });

  entry_list = await get_entry_list();
  entry_list.forEach(entry => {
    sideboard.insertAdjacentHTML("beforeend", `
      <div class="entry" data-type="${entry.type}" data-id="${entry.entry_id}">
        <button class="toggle_description">${entry.name}</button>
        <div class="description" hidden>${entry.description}</div>
        <button class="add_to_sheet">Add to sheet</button>
        <button class="remove_entry">Delete</button>
      </div>`)
  });

  sideboard.addEventListener("click", async (event) => {
    event.preventDefault();
    if (event.target.classList.contains("toggle_description")) {
      const entry_div = event.target.closest(".entry");
      const description_div = entry_div.querySelector(".description");
      description_div.hidden = !description_div.hidden;
    }
    else if (event.target.classList.contains("remove_entry")) {
      const entry_div = event.target.closest(".entry");
      const entry_id = entry_div.dataset.id;
      entry_div.remove();
      await fetch(`http://localhost:5000/entries/remove/${entry_id}`,
        {
          method: "DELETE",
          credentials: "include"
        });
      sheet_entry_list = sheet_entry_list.filter(id => id != entry_id);
      refresh_entries();
    }
    else if (event.target.classList.contains("add_to_sheet")) {
      const entry_div = event.target.closest(".entry");
      const entry_id = entry_div.dataset.id;
      sheet_entry_list.push(entry_id);
      refresh_entries();
    }
  });
}


document.addEventListener("click", async(e) => {
  e.preventDefault();
  if (e.target.classList.contains("cancel_entry")) {
    document.querySelector(".entry_model").style.display = "none";
  }
});

document.addEventListener("click", async(e) => {
  e.preventDefault();
  if (e.target.classList.contains("save_entry")) {
    const packet = {
      entry_id: "new",
      name: document.getElementById("entry_name").value,
      description: document.getElementById("entry_description").value,
      type: document.getElementById("entry_type").value,
      action_cost: Number(document.getElementById("action_cost").value)
    };

    await fetch(`http://localhost:5000/entries/add`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(packet)
    });
    document.querySelector(".entry_model").style.display = "none";
    build_sideboard();
  }
})

window.addEventListener("load", async() => {
  await build_sideboard();
});
window.onload = set_sheet;

const skillDetails = {
    "Acrobatics": ["✦", "Balance and agility"],
    "Animal Handling": ["♞", "Understanding animals"],
    "Arcana": ["✧", "Knowledge of magic"],
    "Atheltics": ["⚔", "Strength and physical power"],
    "Deception": ["◈", "Trickery and disguises"],
    "History": ["▤", "Knowledge of the past"],
    "Insight": ["◉", "Reading people's intentions"],
    "Intimidation": ["♜", "Influencing through fear"],
    "Investigation": ["⌕", "Searching for clues"],
    "Medicine": ["✚", "Treating wounds and illness"],
    "Nature": ["❀", "Knowledge of the natural world"],
    "Perception": ["◎", "Noticing hidden details"],
    "Performance": ["♫", "Music, acting, and entertainment"],
    "Persuasion": ["❖", "Convincing others"],
    "Religion": ["✺", "Knowledge of faith and deities"],
    "Sleight of Hand": ["✥", "Quick and precise hand movements"],
    "Stealth": ["☾", "Moving without being noticed"],
    "Survival": ["♧", "Tracking and surviving outdoors"]
};

document.querySelectorAll("#skills_list > div").forEach((row, index) => {
    const button = row.querySelector("button.skill");
    if (!button) return;

    const label = row.querySelector("label");
    const name = button.name;

    const details = skillDetails[name] || ["✦", "Adventurer ability"];

    row.classList.add("skill-card");

    const icon = document.createElement("span");
    icon.className = "skill-icon";
    icon.textContent = details[0];
    icon.setAttribute("aria-hidden", "true");

    const info = document.createElement("div");
    info.className = "skill-info";

    const title = document.createElement("strong");
    title.textContent = label ? label.textContent : name;

    const description = document.createElement("p");
    description.textContent = details[1];

    info.append(title, description);

    button.setAttribute("aria-label", `Change proficiency for ${title.textContent}`);
    button.title = `Change ${title.textContent} proficiency`;

    if (label) label.remove();

    row.prepend(icon, info);
    row.style.setProperty("--float-delay", `${-(index % 5) * 0.65}s`);

    setSkillStage(button, button.dataset.stage || 0);
});
