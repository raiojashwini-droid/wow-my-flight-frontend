import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import FlightIcon from '@mui/icons-material/Flight';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { getBackendUrl } from '../config/backend';
import { useAlert } from '../contexts/AlertContext';

export default function SendPQModal({ open, onClose, quote, agentName, onSent }) {
  const { showAlert } = useAlert();
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [greeting, setGreeting] = useState('');
  const [sending, setSending] = useState(false);

  const quoteId = quote?.quoteId || quote?.id || '';
  const origin = quote?.origin || (quote?.route ? quote.route.split('→')[0]?.trim() : 'JFK');
  const destination = quote?.destination || (quote?.route ? quote.route.split('→')[1]?.trim() : 'LHR');
  const customerName = quote?.customerName || 'Valued Traveler';
  const airline = quote?.airline || quote?.options?.[0]?.airline || 'Emirates';
  const flightNumber = quote?.flightNumber || quote?.options?.[0]?.flightNumber || '';
  const cabinClass = quote?.cabinClass || 'Economy';
  const departureDate = quote?.departureDate || '';
  const totalPrice = Number(quote?.primaryCustomerPrice || quote?.totalPrice || 0);
  const displayAgent = agentName || quote?.agentName || 'Wow My Flight Concierge';

  const dealUrl = `${window.location.origin}/#/deal/${encodeURIComponent(quoteId)}`;

  useEffect(() => {
    if (open && quote) {
      setToEmail(quote.customerEmail || '');
      setSubject(`Wow My Flight Quote — Flight to ${destination} — $${totalPrice.toLocaleString()} USD`);
      setGreeting(
        `Dear ${customerName},\nThank you for choosing WOW MY FLIGHT!\nBelow you can find the ticket options currently available per your request. Please don't hesitate to contact me in the event any questions arise. I'll be glad to assist you at any moment.\nTo see the full details of the provided flight options, please click the "View Deal" button below.`
      );
    }
  }, [open, quote, customerName, destination, totalPrice]);

  const handleSendPQ = async () => {
    if (!toEmail?.trim()) {
      showAlert('Please enter customer email address.', 'warning');
      return;
    }

    setSending(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const res = await fetch(`${getBackendUrl()}/api/quotes/${encodeURIComponent(quoteId)}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          channel: 'email',
          recipient: toEmail.trim(),
          subject: subject.trim(),
          customGreeting: greeting,
          dealUrl,
          quoteSnapshot: {
            id: quoteId,
            quoteId,
            customerName,
            customerEmail: toEmail.trim(),
            origin,
            destination,
            airline,
            flightNumber,
            cabinClass,
            departureDate,
            totalPrice,
            agentName: displayAgent,
          },
        }),
      });
      clearTimeout(timeoutId);

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to send Price Quote email');
      }

      showAlert(`✓ Price Quote ${quoteId} sent via Email to ${toEmail}!`, 'success');
      if (onSent) onSent(quoteId);
      onClose();
    } catch (err) {
      const msg = err.name === 'AbortError'
        ? 'Email server timed out. Check SMTP / MXroute settings.'
        : err.message;
      showAlert(`Email send failed: ${msg}`, 'error');
    } finally {
      setSending(false);
    }
  };

  if (!quote) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#0F172A', color: '#FFF', py: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FlightIcon sx={{ color: '#38BDF8' }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
            Send PQ — Flight Quote Email ({quoteId})
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#CBD5E1' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ bgcolor: '#F8FAFC', p: 2.5 }}>
        {/* Email Header Controls */}
        <Box sx={{ display: 'grid', gap: 1.5, mb: 2.5 }}>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <TextField
              size="small"
              label="To (Customer Email) *"
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              sx={{ flex: 1, minWidth: 240, bgcolor: '#FFF' }}
            />
            <TextField
              size="small"
              label="Subject *"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              sx={{ flex: 1.5, minWidth: 280, bgcolor: '#FFF' }}
            />
          </Box>
          <TextField
            size="small"
            multiline
            rows={3}
            label="Greeting Message"
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            sx={{ bgcolor: '#FFF' }}
          />
        </Box>

        <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', display: 'block', mb: 1, letterSpacing: '0.05em' }}>
          LIVE EMAIL PREVIEW (WHAT CUSTOMER RECEIVES IN INBOX)
        </Typography>

        {/* Visual HTML Preview Card */}
        <Paper elevation={0} sx={{ border: '1px solid #CBD5E1', borderRadius: 2.5, overflow: 'hidden', bgcolor: '#FFF' }}>
          {/* Brand Top */}
          <Box sx={{ px: 3, py: 2, bgcolor: '#0F172A', color: '#FFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: 0.5 }}>
              ✈️ WOW MY FLIGHT
            </Typography>
            <Box sx={{ textAlign: 'right' }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{displayAgent}</Typography>
              <Typography variant="caption" sx={{ color: '#CBD5E1' }}>+1 (850) 332-9681</Typography>
            </Box>
          </Box>

          <Box sx={{ p: 3 }}>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-line', color: '#334155', lineHeight: 1.6, mb: 2.5 }}>
              {greeting}
            </Typography>

            <Box sx={{ textAlign: 'center', mb: 2 }}>
              <Typography variant="h5" sx={{ fontWeight: 900, color: '#0F172A' }}>
                {origin} — {destination}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {departureDate ? `Departure: ${departureDate} • ` : ''}{cabinClass}
              </Typography>
            </Box>

            {/* Option Card */}
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: '#F8FAFC', borderColor: '#CBD5E1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Chip label={`Option #1 • ${quoteId}`} size="small" color="primary" sx={{ fontWeight: 800, mb: 0.8 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F172A' }}>
                  {airline} {flightNumber ? `(${flightNumber})` : ''}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Route: <strong>{origin} → {destination}</strong> • {cabinClass}
                </Typography>
              </Box>
              <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                <Typography variant="h5" sx={{ fontWeight: 900, color: '#0F172A' }}>
                  ${totalPrice.toLocaleString()} <Typography component="span" variant="caption" sx={{ fontWeight: 800 }}>USD</Typography>
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  Total per adult (incl. taxes)
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                  onClick={() => window.open(dealUrl, '_blank')}
                  sx={{ fontWeight: 800, textTransform: 'none', borderRadius: 1.5 }}
                >
                  View Deal
                </Button>
              </Box>
            </Paper>

            <Divider sx={{ my: 2 }} />
            <Box sx={{ p: 1.2, bgcolor: '#EFF6FF', borderRadius: 1.5, textAlign: 'center' }}>
              <Typography variant="caption" sx={{ color: '#1E40AF', fontWeight: 600 }}>
                The quoted prices are not guaranteed until the tickets are issued.
              </Typography>
            </Box>
          </Box>
        </Paper>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.75, bgcolor: '#FFF' }}>
        <Button onClick={onClose} variant="outlined" disabled={sending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleSendPQ}
          disabled={sending}
          startIcon={sending ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
          sx={{ fontWeight: 800, px: 3 }}
        >
          {sending ? 'Sending...' : 'Send PQ Email'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
