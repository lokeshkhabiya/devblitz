import { Command, Flags } from "@oclif/core";
import inquirer from "inquirer";
import { login, logout, getCurrentUser, isAuthenticated } from "../utils/auth.js";
import { success, error, info } from "../utils/helpers.js";
import ora from "ora";

export default class Login extends Command {
    static description = "Authenticate with DevBlitz";

    static flags = {
        logout: Flags.boolean({
            description: "Log out from DevBlitz",
            char: "l",
        }),
    };

    async run() {
        const { flags } = await this.parse(Login);

        if (flags.logout) {
            logout();
            success("Logged out successfully");
            return;
        }

        // Check if already logged in
        if (isAuthenticated()) {
            const user = getCurrentUser();
            if (user) {
                info(`Already logged in as ${user.email}`);
                const { shouldLogout } = await inquirer.prompt([
                    {
                        type: "confirm",
                        name: "shouldLogout",
                        message: "Do you want to log out?",
                        default: false,
                    },
                ]);
                if (shouldLogout) {
                    logout();
                    success("Logged out successfully");
                }
                return;
            }
        }

        // Prompt for credentials
        const credentials = await inquirer.prompt([
            {
                type: "input",
                name: "email",
                message: "Email:",
                validate: (input) => {
                    if (!input || !input.includes("@")) {
                        return "Please enter a valid email address";
                    }
                    return true;
                },
            },
            {
                type: "password",
                name: "password",
                message: "Password:",
                validate: (input) => {
                    if (!input || input.length < 1) {
                        return "Password cannot be empty";
                    }
                    return true;
                },
            },
        ]);

        try {
            const spinner = ora("Logging in...").start();
            const authResponse = await login(credentials);
            spinner.succeed("Login successful!");
            
            success(`Welcome, ${authResponse.user.name}!`);
        } catch (err: any) {
            error(err.message || "Login failed");
            this.exit(1);
        }
    }
}