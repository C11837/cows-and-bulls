// @ts-check
const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:8501';

// Helper: wait for Streamlit to finish loading (spinner disappears)
async function waitForStreamlit(page) {
  await page.waitForSelector('[data-testid="stApp"]', { timeout: 15000 });
  // Wait for Streamlit's running indicator to clear
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="stStatusWidget"]'),
    { timeout: 15000 }
  ).catch(() => {}); // tolerate if element was never present
  await page.waitForTimeout(800);
}

// Helper: select a value from a Streamlit custom combobox (not a native <select>)
async function selectStreamlitOption(page, labelText, value) {
  // Click the combobox wrapper to open the dropdown
  const combobox = page.getByRole('combobox', { name: new RegExp(labelText, 'i') });
  await combobox.click();
  // Click the target option in the listbox
  await page.getByRole('option', { name: value }).click();
  await page.waitForTimeout(500);
}

// Helper: navigate to home and reset state
async function goHome(page) {
  await page.goto(BASE_URL);
  await waitForStreamlit(page);
}

// Helper: create a Computer vs User room with default settings (2 digits, 7 attempts)
async function createComputerRoom(page) {
  await goHome(page);
  await page.getByRole('button', { name: 'Create Room' }).click();
  await waitForStreamlit(page);
}

// ─────────────────────────────────────────────────────────────────────────────
// TC001 – Page loads with correct title and home screen elements
// ─────────────────────────────────────────────────────────────────────────────
test('TC001 – Home screen loads with title and key UI elements', async ({ page }) => {
  await goHome(page);

  // Page title
  await expect(page).toHaveTitle('Cows & Bulls');

  // Main heading
  await expect(page.getByRole('heading', { name: /Cows & Bulls/i }).first()).toBeVisible();

  // Create Room section
  await expect(page.getByRole('heading', { name: 'Create Room' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create Room' })).toBeVisible();

  // Join Room section
  await expect(page.getByRole('heading', { name: 'Join Room' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Join Room' })).toBeVisible();
  await expect(page.getByPlaceholder('e.g. A3K9BZ')).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC002 – Create Room (Computer vs User) generates a room code and starts game
// ─────────────────────────────────────────────────────────────────────────────
test('TC002 – Create Room starts Computer vs User game with room code', async ({ page }) => {
  await createComputerRoom(page);

  // Sidebar shows a room code (6 uppercase alphanumeric chars)
  const sidebar = page.locator('[data-testid="stSidebar"]');
  await expect(sidebar.getByText(/Room Code/i)).toBeVisible();

  // Game heading present
  await expect(page.getByRole('heading', { name: /Computer vs You/i })).toBeVisible();

  // Attempt counter shows 7/7
  await expect(page.getByText(/Attempts remaining: 7 \/ 7/i)).toBeVisible();

  // Guess input is present
  await expect(page.getByPlaceholder('e.g. 01')).toBeVisible();

  // Submit Guess button present
  await expect(page.getByRole('button', { name: 'Submit Guess' })).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC003 – Submitting a valid 2-digit guess records entry in history table
// ─────────────────────────────────────────────────────────────────────────────
test('TC003 – Valid 2-digit guess appears in history table with Bulls & Cows', async ({ page }) => {
  await createComputerRoom(page);

  const guessInput = page.getByPlaceholder('e.g. 01');
  await guessInput.fill('12');
  await page.getByRole('button', { name: 'Submit Guess' }).click();
  await waitForStreamlit(page);

  // Attempt counter decremented to 6
  await expect(page.getByText(/Attempts remaining: 6 \/ 7/i)).toBeVisible();

  // History table has the guess row
  const table = page.getByRole('table');
  await expect(table).toBeVisible();
  await expect(table.getByRole('cell', { name: '12' })).toBeVisible();

  // Table headers present
  await expect(table.getByRole('columnheader', { name: 'Bulls' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'Cows' })).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC004 – Submitting a guess that is too short shows a warning
// ─────────────────────────────────────────────────────────────────────────────
test('TC004 – Single-digit guess shows validation warning', async ({ page }) => {
  await createComputerRoom(page);

  const guessInput = page.getByPlaceholder('e.g. 01');
  await guessInput.fill('5');
  await page.getByRole('button', { name: 'Submit Guess' }).click();
  await waitForStreamlit(page);

  // Warning message about digit count
  await expect(page.getByText(/Guess must be exactly 2 digit/i)).toBeVisible();

  // Attempt counter should NOT change (still 7/7)
  await expect(page.getByText(/Attempts remaining: 7 \/ 7/i)).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC005 – Submitting non-numeric input shows a validation warning
// ─────────────────────────────────────────────────────────────────────────────
test('TC005 – Non-numeric guess shows validation warning', async ({ page }) => {
  await createComputerRoom(page);

  const guessInput = page.getByPlaceholder('e.g. 01');
  await guessInput.fill('ab');
  await page.getByRole('button', { name: 'Submit Guess' }).click();
  await waitForStreamlit(page);

  await expect(page.getByText(/Only numeric digits are allowed/i)).toBeVisible();
  await expect(page.getByText(/Attempts remaining: 7 \/ 7/i)).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC006 – Repeated digits in guess shows a validation warning
// ─────────────────────────────────────────────────────────────────────────────
test('TC006 – Repeated-digit guess (e.g. 11) shows validation warning', async ({ page }) => {
  await createComputerRoom(page);

  const guessInput = page.getByPlaceholder('e.g. 01');
  await guessInput.fill('11');
  await page.getByRole('button', { name: 'Submit Guess' }).click();
  await waitForStreamlit(page);

  await expect(page.getByText(/All digits must be unique/i)).toBeVisible();
  await expect(page.getByText(/Attempts remaining: 7 \/ 7/i)).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC007 – Join Room with an invalid code shows an error
// ─────────────────────────────────────────────────────────────────────────────
test('TC007 – Invalid room code shows error on Join Room', async ({ page }) => {
  await goHome(page);

  await page.getByPlaceholder('e.g. A3K9BZ').fill('XXXXXX');
  await page.getByRole('button', { name: 'Join Room' }).click();
  await waitForStreamlit(page);

  await expect(page.getByText(/Room not found/i)).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC008 – Reset / New Game button returns to home screen
// ─────────────────────────────────────────────────────────────────────────────
test('TC008 – Reset button returns to home screen', async ({ page }) => {
  await createComputerRoom(page);

  // Confirm we are in-game
  await expect(page.getByRole('heading', { name: /Computer vs You/i })).toBeVisible();

  // Click Reset in sidebar
  await page.getByRole('button', { name: /Reset \/ New Game/i }).click();
  await waitForStreamlit(page);

  // Should be back to home screen
  await expect(page.getByRole('heading', { name: 'Create Room' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create Room' })).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC009 – Create Room with 3-digit count shows correct prompt
// ─────────────────────────────────────────────────────────────────────────────
test('TC009 – Creating a 3-digit room shows 3-digit guess prompt', async ({ page }) => {
  await goHome(page);

  // Change Digit Count to 3 using Streamlit's custom combobox
  await selectStreamlitOption(page, 'Digit Count', '3');
  await waitForStreamlit(page);

  await page.getByRole('button', { name: 'Create Room' }).click();
  await waitForStreamlit(page);

  // Guess input placeholder should reflect 3 digits
  await expect(page.getByPlaceholder('e.g. 012')).toBeVisible();

  // Sidebar shows Digits: 3
  await expect(page.locator('[data-testid="stSidebar"]').getByText('Digits: 3')).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC010 – Create Room with 5 max attempts shows correct counter
// ─────────────────────────────────────────────────────────────────────────────
test('TC010 – Creating a room with 5 max attempts shows 5/5 counter', async ({ page }) => {
  await goHome(page);

  // Change Max Attempts to 5 using Streamlit's custom combobox
  await selectStreamlitOption(page, 'Max Attempts', '5');
  await waitForStreamlit(page);

  await page.getByRole('button', { name: 'Create Room' }).click();
  await waitForStreamlit(page);

  await expect(page.getByText(/Attempts remaining: 5 \/ 5/i)).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC011 – Join Room with a valid room code re-joins within the same session
// Note: Streamlit session state is per-browser-session; rooms are stored in
// st.session_state and are only accessible within the same session.
// ─────────────────────────────────────────────────────────────────────────────
test('TC011 – Valid room code allows re-joining the game from home screen', async ({ page }) => {
  // Create a room (stores room in current session state)
  await createComputerRoom(page);

  // Grab the room code from sidebar
  const roomCodeEl = page.locator('.room-code');
  await expect(roomCodeEl).toBeVisible();
  const roomCode = (await roomCodeEl.textContent()).trim();
  expect(roomCode).toMatch(/^[A-Z0-9]{6}$/);

  // Click Reset to go back to home screen (session state persists, room stays in rooms dict)
  await page.getByRole('button', { name: /Reset \/ New Game/i }).click();
  await waitForStreamlit(page);

  // Verify we're back on the home screen
  await expect(page.getByRole('heading', { name: 'Create Room' })).toBeVisible();

  // Join the room using the saved code
  await page.getByPlaceholder('e.g. A3K9BZ').fill(roomCode);
  await page.getByRole('button', { name: 'Join Room' }).click();
  await waitForStreamlit(page);

  // Should now be back in the game
  await expect(page.getByRole('heading', { name: /Computer vs You/i })).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC012 – How to Play expander on home screen opens with rules content
// ─────────────────────────────────────────────────────────────────────────────
test('TC012 – How to Play expander reveals rules content', async ({ page }) => {
  await goHome(page);

  const expander = page.getByText(/How to Play/i);
  await expander.click();
  await waitForStreamlit(page);

  await expect(page.getByText(/Guess the secret number/i)).toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// TC013 – Hint button appears after 4 failed attempts
// ─────────────────────────────────────────────────────────────────────────────
test('TC013 – Hint button unlocks after 4 failed guesses', async ({ page }) => {
  await createComputerRoom(page);

  // Submit 4 invalid-result guesses (not the secret — we submits unique valid guesses)
  const guesses = ['12', '34', '56', '78'];
  for (const g of guesses) {
    const guessInput = page.getByRole('textbox').filter({ hasText: '' }).first();
    // Re-locate the input each iteration (Streamlit re-renders with new key)
    const input = page.locator('input[aria-label*="digit guess"]').or(
      page.getByRole('textbox', { name: /digit guess/i })
    );
    await input.fill(g);
    await page.getByRole('button', { name: 'Submit Guess' }).click();
    await waitForStreamlit(page);
  }

  // After 4 failed attempts, hint button should be visible
  await expect(page.getByRole('button', { name: /Use Hint/i })).toBeVisible();
});
