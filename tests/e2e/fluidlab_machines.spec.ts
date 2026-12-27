import { expect, test } from '@playwright/test';

test.describe('FLUIDLAB — Parcours complets machines, modèles .glb, accessibilité et hors-ligne', () => {
  test('parcours Accueil épuré, Menu Déroulant, Pompe, Turbine, Compresseur et indexation Ctrl+K', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.getByText('FLUIDLAB').first()).toBeVisible();

    // Vérifier qu'aucune barre d'onglets inférieure n'est rendue
    await expect(page.getByRole('navigation', { name: /Navigation mobile par onglets/i })).toHaveCount(0);

    // 1. Pompe centrifuge via le menu déroulant supérieur "Machines 3D"
    await page.getByRole('button', { name: /Machines 3D/i }).click();
    await page.getByRole('menuitem', { name: /Pompes & Machines/i }).click();
    await expect(page).toHaveURL(/\/pompes$/);
    await expect(page.getByText(/Point de fonctionnement|Courbe/i).first()).toBeVisible();

    // 2. Turbine hydraulique (Pelton / Francis / Kaplan)
    await page.getByRole('button', { name: /Turbines hydrauliques/i }).first().click();
    await expect(page).toHaveURL(/\/turbines$/);
    await expect(page.getByText(/Euler|Pelton|Francis/i).first()).toBeVisible();

    // 3. Compresseur (Piston / Vis / Centrifuge)
    await page.getByRole('button', { name: /Compresseurs & Gaz/i }).first().click();
    await expect(page).toHaveURL(/\/compresseurs$/);
    await expect(page.getByText(/Piston|Centrifuge|isentropique/i).first()).toBeVisible();

    // 4. Palette Ctrl/Cmd + K indexe les 10 machines du catalogue
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Palette de commandes/i });
    await expect(dialog).toBeVisible();
    const searchInput = dialog.getByRole('searchbox');
    await searchInput.fill('Pelton');
    await expect(dialog.getByText(/Turbine Pelton/i).first()).toBeVisible();
    await searchInput.press('Enter');
    await expect(page).toHaveURL(/\/turbines$/);
  });

  test('atelier Modèles 3D utilisateur (.glb), persistance IndexedDB et éclatement automatique', async ({
    page,
  }) => {
    await page.goto('/modeles-3d');
    await expect(page.getByRole('heading', { name: /Modèles 3D utilisateur/i })).toBeVisible();

    // Générer un assemblage .glb de test et vérifier la persistance IndexedDB après rechargement
    await page.getByRole('button', { name: /Générer une pompe \.glb de test/i }).click();
    await expect(page.getByText(/Pompe centrifuge CAO \(démo \.glb\)/i).first()).toBeVisible();
    await expect(page.getByText(/Éditeur de pièces/i)).toBeVisible();

    await page.reload();
    await expect(page.getByText(/Pompe centrifuge CAO \(démo \.glb\)/i).first()).toBeVisible();

    // Vérifier l’indexation du modèle personnalisé dans Ctrl+K
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Palette de commandes/i });
    await dialog.getByRole('searchbox').fill('démo .glb');
    await expect(dialog.getByText(/Pompe centrifuge CAO/i).first()).toBeVisible();
  });

  test('accessibilité clavier, bascule i18n FR/EN et fonctionnement hors-ligne', async ({
    page,
    context,
  }) => {
    await page.goto('/parametres');
    const selectLang = page.getByLabel(/Langue de l’interface|Langue active|Active language|Interface language/i);
    await selectLang.selectOption('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText('Custom 3D Models').first()).toBeVisible();

    await selectLang.selectOption('fr');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

    // Simulation hors-ligne : les calculateurs SI et données locales restent opérationnels
    await page.goto('/calculs');
    await context.setOffline(true);
    await expect(page.getByText(/Hors ligne/i).first()).toBeVisible();
    await expect(page.getByText(/Reynolds|Calculs/i).first()).toBeVisible();
    await context.setOffline(false);
  });
});
