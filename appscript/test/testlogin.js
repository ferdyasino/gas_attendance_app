/**
 * =====================================================
 * LOGIN TEST SUITE
 * =====================================================
 */
function testLoginResolver() {

  Logger.log("=== LOGIN TEST START ===");

  // -----------------------------------------------------
  // TEST CASES
  // -----------------------------------------------------
  const testEmails = [
    "ferdyasino@gmail.com",              // OWNER
    "carlos.billones.jr@example.com",    // EMPLOYEE (existing in workspace)
    "unknown.user@example.com"           // NOT FOUND
  ];

  for (let i = 0; i < testEmails.length; i++) {

    const email = testEmails[i];

    Logger.log("\n----------------------------");
    Logger.log("Testing login: " + email);

    try {

      const result = resolveLogin(email);

      if (!result) {
        Logger.log("❌ LOGIN FAILED: Email not found");
      } else {
        Logger.log("✅ LOGIN SUCCESS");
        Logger.log(JSON.stringify(result, null, 2));
      }

    } catch (e) {
      Logger.log("❌ ERROR: " + e.message);
    }
  }

  Logger.log("=== LOGIN TEST END ===");
}

function testSingleLogin(email) {
  Logger.log(resolveLogin(email));
}

function test(){
    testSingleLogin("ferdyasino@gmail.com");
}