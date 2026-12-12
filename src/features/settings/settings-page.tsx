import ThemeSwitcher from "@/app/navigation/theme-switcher";

const Settingspage = () => {
	return (
		<section>
			<h1>Settings</h1>
			<p>Manage your Folio prefernces.</p>

			<section aria-labelledby="appearance-heading">
				<h2 id="appearance-heading">Appearance</h2>
				<p>Choose your preferred colour theme.</p>

				<ThemeSwitcher />
			</section>
		</section>
	);
};

export default Settingspage;
