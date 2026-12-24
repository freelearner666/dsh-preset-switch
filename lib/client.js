window.__ModuleLoader__.load({
	id: `dsh-preset-switch`,
	factory: require => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: `Module` });

		const React = require(`react`);
		const primitives = require(`@deepseek-ai/dsh-client-ui-primitives/client`);
		const h = React.createElement;

		function createHeaderPicker(ctx) {
			return function PresetSwitchHeader(props) {
				const sessionId = props.sessionId;
				const useSessions = props.useSessions;
				const preset = useSessions(function (state) {
					const values = state.byId[sessionId] && state.byId[sessionId].projectionValues;
					return values && typeof values.agentPreset === `string` ? values.agentPreset : undefined;
				});
				const [options, setOptions] = React.useState(null);
				const [open, setOpen] = React.useState(false);
				const [busy, setBusy] = React.useState(false);
				const [failure, setFailure] = React.useState(null);

				React.useEffect(function () {
					if (preset === undefined || options !== null) return;
					let alive = true;
					ctx.remote.agentPresets.list().then(function (result) {
						if (!alive) return;
						const presets = result && result.ok && result.value && Array.isArray(result.value.presets) ? result.value.presets : [];
						setOptions(presets.filter(function (p) { return p && p.broken === undefined; }));
					}, function () { if (alive) setOptions([]); });
					return function () { alive = false; };
				}, [preset, options]);

				if (preset === undefined) return null;

				const list = options || [];
				const chosen = list.find(function (o) { return o.id === preset; });
				const label = chosen && chosen.name ? chosen.name : preset;

				const pick = function (id) {
					setOpen(false);
					if (id === preset || busy) return;
					setBusy(true);
					setFailure(null);
					ctx.remote.agentPresets.select(sessionId, id).then(function (result) {
						setBusy(false);
						if (!result || !result.ok) {
							const error = result && result.error;
							const reason = error && error.details && typeof error.details.reason === `string`
								? error.details.reason
								: (error && error.message) || `switch failed`;
							setFailure(reason);
						}
					}, function (error) {
						setBusy(false);
						setFailure(error && error.message ? error.message : String(error));
					});
				};

				const button = h(`button`, {
					type: `button`,
					title: chosen && chosen.description ? chosen.description : `Switch agent preset`,
					'aria-haspopup': `menu`,
					'aria-expanded': open,
					disabled: busy || list.length === 0,
					onClick: function () { setOpen(function (v) { return !v; }); },
					style: {
						display: `inline-flex`, alignItems: `center`, gap: `4px`, height: `22px`,
						padding: `0 4px 0 2px`, margin: 0, border: `none`, outline: `none`,
						borderRadius: `var(--dsw-radius-xs)`,
						background: `var(--dsw-alias-fill-tsp-secondary)`,
						color: `var(--dsw-alias-label-tertiary)`,
						fontSize: `12px`, lineHeight: `22px`, whiteSpace: `nowrap`, cursor: `pointer`,
						maxWidth: `220px`, overflow: `hidden`,
					},
				}, [
					h(primitives.IconAgentPresetOutlineRegular, { key: `icon`, size: 14 }),
					h(`span`, { key: `label`, style: { overflow: `hidden`, textOverflow: `ellipsis` } }, label),
					h(primitives.IconChevronDownOutlineRegular, { key: `chevron`, size: 12 }),
				]);

				const menu = h(primitives.Menu, {
					open: open,
					onClose: function () { setOpen(false); },
					items: list.map(function (o) { return { id: o.id, label: o.name || o.id }; }),
					selectedId: preset,
					onSelect: pick,
					align: `start`,
					side: `bottom`,
					portal: true,
					anchor: button,
				});

				if (failure === null) return menu;
				return h(React.Fragment, null,
					menu,
					h(`span`, { role: `alert`, style: { marginLeft: `6px`, fontSize: `12px`, color: `var(--dsw-alias-state-error-primary)` } }, failure));
			};
		}

		function apply(ctx) {
			ctx.inject([`slots`, `conversation`], function (scope) {
				scope.effect(function () {
					const dispose = scope.slots.register({
						name: `conversation.session.header.actions`,
						id: `preset-switch`,
						order: -10,
					}, createHeaderPicker(ctx));
					return function () { if (typeof dispose === `function`) dispose(); };
				}, `dsh-preset-switch: header picker`);
			});
		}

		exports.inject = [`slots`, `remote`, `remote.agentPresets`];
		exports.apply = apply;
		return module.exports;
	},
});
